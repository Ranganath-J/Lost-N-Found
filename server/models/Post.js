const mongoose = require("mongoose");
const { tokenize } = require("../utils/matcher");

const CATEGORIES = [
  "ID Card",
  "Electronics",
  "Books & Notes",
  "Bags",
  "Accessories",
  "Clothing",
  "Keys",
  "Bottle & Lunchbox",
  "Stationery",
  "Other",
];

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["LOST", "FOUND"],
      required: [true, "Post type (LOST or FOUND) is required"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [80, "Title cannot exceed 80 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: "Please select a valid category",
      },
      required: [true, "Category is required"],
    },
    // Free-text item type when category is "Other"
    customCategory: {
      type: String,
      trim: true,
      maxlength: [50, "Custom item type cannot exceed 50 characters"],
      default: "",
    },
    location: {
      type: String,
      required: [true, "Location on campus is required"],
      trim: true,
      maxlength: [100, "Location cannot exceed 100 characters"],
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      validate: {
        validator: function (value) {
          // Allow dates up to the end of today so timezone offsets on date inputs don't fail
          const endOfToday = new Date();
          endOfToday.setHours(23, 59, 59, 999);
          return value <= endOfToday;
        },
        message: "Date cannot be in the future",
      },
    },
    imageUrl: {
      type: String,
      default: "",
    },
    imageId: {
      type: String,
      default: "",
    },
    contactPreference: {
      type: String,
      enum: ["EMAIL", "PHONE", "BOTH"],
      default: "EMAIL",
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["OPEN", "RESOLVED"],
      default: "OPEN",
    },
    // Precomputed normalized tokens used by the matching algorithm
    keywords: {
      type: [String],
      default: [],
    },
    // Public sightings / claim tips posted by logged-in students
    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        text: {
          type: String,
          required: [true, "Comment text is required"],
          trim: true,
          maxlength: [400, "Comment cannot exceed 400 characters"],
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

// Indexes for text search and common feed/match filters
postSchema.index({ title: "text", description: "text" });
postSchema.index({ type: 1, category: 1, status: 1, date: -1 });

// Automatically extract searchable keywords whenever title, description, or customCategory changes
postSchema.pre("save", function (next) {
  if (
    this.isModified("title") ||
    this.isModified("description") ||
    this.isModified("customCategory") ||
    this.keywords.length === 0
  ) {
    this.keywords = tokenize(
      `${this.title} ${this.description} ${this.customCategory || ""}`
    );
  }
  next();
});

const Post = mongoose.model("Post", postSchema);

module.exports = Post;
module.exports.CATEGORIES = CATEGORIES;
