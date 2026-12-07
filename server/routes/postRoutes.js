const express = require("express");
const {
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
} = require("../controllers/postController");
const { protect, optionalAuth } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

// Static paths must come BEFORE /:id so Express doesn't treat them as post IDs
router.get("/stats", getBoardStats);
router.get("/mine", protect, getMyPosts);

router.get("/", getPosts);
router.get("/:id", optionalAuth, getPostById);
router.get("/:id/matches", getPostMatches);

router.post("/", protect, upload.single("image"), createPost);
router.put("/:id", protect, upload.single("image"), updatePost);
router.delete("/:id", protect, deletePost);
router.patch("/:id/resolve", protect, resolvePost);
router.patch("/:id/reopen", protect, reopenPost);

router.post("/:id/comments", protect, addComment);
router.delete("/:id/comments/:commentId", protect, deleteComment);

module.exports = router;
