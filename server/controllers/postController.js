const mongoose = require("mongoose");
const Post = require("../models/Post");
const { uploadImage, deleteImage } = require("../utils/uploadToCloudinary");
const { findMatches } = require("../utils/matcher");

// Escape user input before building RegExp so special characters don't break queries
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getBaseUrl(req) {
  return `${req.protocol}://${req.get("host")}`;
}

// GET /api/posts (public feed with search, filters, and pagination)
async function getPosts(req, res, next) {
  try {
    const {
      q,
      type,
      category,
      location,
      from,
      to,
      status = "OPEN",
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (type && ["LOST", "FOUND"].includes(type.toUpperCase())) {
      filter.type = type.toUpperCase();
    }

    if (category) {
      filter.category = category;
    }

    if (location && location.trim()) {
      filter.location = new RegExp(escapeRegex(location.trim()), "i");
    }

    if (q && q.trim()) {
      const searchRegex = new RegExp(escapeRegex(q.trim()), "i");
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex },
      ];
    }

    if (from || to) {
      filter.date = {};
      if (from) {
        const fromDate = new Date(from);
        if (!Number.isNaN(fromDate.getTime())) {
          filter.date.$gte = fromDate;
        }
      }
      if (to) {
        const toDate = new Date(to);
        if (!Number.isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          filter.date.$lte = toDate;
        }
      }
      if (Object.keys(filter.date).length === 0) {
        delete filter.date;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [posts, total] = await Promise.all([
      Post.find(filter)
        // Never expose email or phone in the public feed
        .select("-contactEmail -contactPhone")
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Post.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    res.json({
      posts,
      page: pageNum,
      totalPages,
      total,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/posts/mine (authenticated user's own posts across all statuses)
async function getMyPosts(req, res, next) {
  try {
    const posts = await Post.find({ user: req.user._id })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.json({ posts });
  } catch (error) {
    next(error);
  }
}

// GET /api/posts/:id (public details; contact info visible only when logged in)
async function getPostById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = await Post.findById(id)
      .populate("user", "name email phone")
      .populate("comments.user", "name");
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const postObj = post.toObject();
    const safeUser = {
      _id: post.user._id,
      name: post.user.name,
    };

    // Expose email/phone only to logged-in users and only per contactPreference
    if (req.user) {
      if (
        post.contactPreference === "EMAIL" ||
        post.contactPreference === "BOTH"
      ) {
        safeUser.email = post.contactEmail || post.user.email;
      }
      if (
        post.contactPreference === "PHONE" ||
        post.contactPreference === "BOTH"
      ) {
        safeUser.phone = post.contactPhone || post.user.phone || "";
      }
    }

    postObj.user = safeUser;
    // Only expose raw contactEmail/contactPhone fields to the post owner for editing
    const isOwner =
      req.user && post.user._id.toString() === req.user._id.toString();
    if (!isOwner) {
      delete postObj.contactEmail;
      delete postObj.contactPhone;
    }
    res.json({ post: postObj });
  } catch (error) {
    next(error);
  }
}

// POST /api/posts
async function createPost(req, res, next) {
  let uploadedImage = { imageUrl: "", imageId: "" };

  try {
    const {
      type,
      title,
      description,
      category,
      customCategory,
      location,
      date,
      contactPreference,
      contactEmail,
      contactPhone,
    } = req.body;

    if (category === "Other" && (!customCategory || !String(customCategory).trim())) {
      return res
        .status(400)
        .json({ message: "Please specify what item was lost or found" });
    }

    const pref = contactPreference || "EMAIL";
    const resolvedEmail =
      pref === "EMAIL" || pref === "BOTH"
        ? String(contactEmail || req.user.email || "").trim().toLowerCase()
        : "";
    const resolvedPhone =
      pref === "PHONE" || pref === "BOTH"
        ? String(contactPhone || req.user.phone || "").trim()
        : "";

    if ((pref === "EMAIL" || pref === "BOTH") && !resolvedEmail) {
      return res.status(400).json({ message: "Contact email is required" });
    }
    if ((pref === "PHONE" || pref === "BOTH") && !resolvedPhone) {
      return res.status(400).json({ message: "Contact phone number is required" });
    }

    if (req.file) {
      uploadedImage = await uploadImage(req.file, getBaseUrl(req));
    }

    const post = await Post.create({
      user: req.user._id,
      type,
      title,
      description,
      category,
      customCategory: category === "Other" ? String(customCategory).trim() : "",
      location,
      date,
      contactPreference: pref,
      contactEmail: resolvedEmail,
      contactPhone: resolvedPhone,
      imageUrl: uploadedImage.imageUrl,
      imageId: uploadedImage.imageId,
    });

    await post.populate("user", "name");
    res.status(201).json({ post });
  } catch (error) {
    // Avoid leaving orphaned uploaded files if post validation fails
    if (uploadedImage.imageId) {
      await deleteImage(uploadedImage.imageId).catch(() => {});
    }
    next(error);
  }
}

// PUT /api/posts/:id (owner only)
async function updatePost(req, res, next) {
  let newUploadedImage = null;

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You are not allowed to edit this post" });
    }

    const allowedFields = [
      "type",
      "title",
      "description",
      "category",
      "customCategory",
      "location",
      "date",
      "contactPreference",
      "contactEmail",
      "contactPhone",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        post[field] = req.body[field];
      }
    }

    if (post.category === "Other") {
      if (!post.customCategory || !String(post.customCategory).trim()) {
        return res
          .status(400)
          .json({ message: "Please specify what item was lost or found" });
      }
    } else {
      post.customCategory = "";
    }

    if (
      (post.contactPreference === "EMAIL" || post.contactPreference === "BOTH") &&
      !String(post.contactEmail || req.user.email || "").trim()
    ) {
      return res.status(400).json({ message: "Contact email is required" });
    }
    if (
      (post.contactPreference === "PHONE" || post.contactPreference === "BOTH") &&
      !String(post.contactPhone || req.user.phone || "").trim()
    ) {
      return res.status(400).json({ message: "Contact phone number is required" });
    }

    const oldImageId = post.imageId;
    if (req.file) {
      newUploadedImage = await uploadImage(req.file, getBaseUrl(req));
      post.imageUrl = newUploadedImage.imageUrl;
      post.imageId = newUploadedImage.imageId;
    }

    await post.save();

    if (newUploadedImage && oldImageId) {
      await deleteImage(oldImageId).catch(() => {});
    }

    await post.populate("user", "name");
    res.json({ post });
  } catch (error) {
    if (newUploadedImage && newUploadedImage.imageId) {
      await deleteImage(newUploadedImage.imageId).catch(() => {});
    }
    next(error);
  }
}

// DELETE /api/posts/:id (owner only)
async function deletePost(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You are not allowed to delete this post" });
    }

    if (post.imageId) {
      await deleteImage(post.imageId).catch(() => {});
    }

    await post.deleteOne();
    res.json({ message: "Post deleted successfully" });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/posts/:id/resolve (owner only)
async function resolvePost(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You are not allowed to resolve this post" });
    }

    post.status = "RESOLVED";
    await post.save();
    await post.populate("user", "name");

    res.json({ post });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/posts/:id/reopen (owner only)
async function reopenPost(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You are not allowed to reopen this post" });
    }

    post.status = "OPEN";
    await post.save();
    await post.populate("user", "name");

    res.json({ post });
  } catch (error) {
    next(error);
  }
}

// GET /api/posts/stats (public summary counts + top campus hotspots)
async function getBoardStats(req, res, next) {
  try {
    const [openLost, openFound, resolved, hotspots] = await Promise.all([
      Post.countDocuments({ status: "OPEN", type: "LOST" }),
      Post.countDocuments({ status: "OPEN", type: "FOUND" }),
      Post.countDocuments({ status: "RESOLVED" }),
      Post.aggregate([
        { $match: { status: "OPEN" } },
        { $group: { _id: "$location", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      openLost,
      openFound,
      resolved,
      hotspots: hotspots.map((h) => ({ location: h._id, count: h.count })),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/posts/:id/comments (auth; add a sighting or tip on a post)
async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const text = String(req.body.text || "").trim();
    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }
    if (text.length > 400) {
      return res
        .status(400)
        .json({ message: "Comment cannot exceed 400 characters" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.comments.push({ user: req.user._id, text });
    await post.save();
    await post.populate("comments.user", "name");

    res.status(201).json({ comments: post.comments });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/posts/:id/comments/:commentId (comment author or post owner)
async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isPostOwner = post.user.toString() === req.user._id.toString();
    const isCommentAuthor = comment.user.toString() === req.user._id.toString();
    if (!isPostOwner && !isCommentAuthor) {
      return res
        .status(403)
        .json({ message: "You are not allowed to delete this comment" });
    }

    comment.deleteOne();
    await post.save();
    await post.populate("comments.user", "name");

    res.json({ comments: post.comments });
  } catch (error) {
    next(error);
  }
}

// GET /api/posts/:id/matches (public; returns top 5 opposite-type OPEN matches)
async function getPostMatches(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Post not found" });
    }

    const sourcePost = await Post.findById(id);
    if (!sourcePost) {
      return res.status(404).json({ message: "Post not found" });
    }

    const oppositeType = sourcePost.type === "LOST" ? "FOUND" : "LOST";
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const minDate = new Date(sourcePost.date.getTime() - thirtyDaysMs);
    const maxDate = new Date(sourcePost.date.getTime() + thirtyDaysMs);

    // Step 1: Prefer candidates in the same category within +-30 days
    let candidates = await Post.find({
      _id: { $ne: sourcePost._id },
      type: oppositeType,
      status: "OPEN",
      category: sourcePost.category,
      date: { $gte: minDate, $lte: maxDate },
    })
      .select("-contactEmail -contactPhone")
      .populate("user", "name");

    // Relax category constraint if few candidates found so strong keyword/location matches still appear
    if (candidates.length < 5) {
      const extraCandidates = await Post.find({
        _id: { $ne: sourcePost._id },
        type: oppositeType,
        status: "OPEN",
        category: { $ne: sourcePost.category },
        date: { $gte: minDate, $lte: maxDate },
      })
        .select("-contactEmail -contactPhone")
        .populate("user", "name");

      candidates = candidates.concat(extraCandidates);
    }

    const matches = findMatches(sourcePost, candidates);
    res.json({ matches });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPosts,
  getBoardStats,
  getMyPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  resolvePost,
  reopenPost,
  addComment,
  deleteComment,
  getPostMatches,
};
