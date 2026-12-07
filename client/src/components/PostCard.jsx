import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useSaved } from "../context/SavedContext";
import { formatDate, getImageUrl } from "../utils/constants";

export default function PostCard({ post, index = 0, footerActions = null }) {
  const { isSaved, toggleSaved } = useSaved();
  const isLost = post.type === "LOST";
  const imageSrc = getImageUrl(post.imageUrl);
  const saved = isSaved(post._id);

  return (
    <motion.article
      className="post-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index, 8) * 0.04 }}
    >
      {imageSrc ? (
        <img src={imageSrc} alt={post.title} loading="lazy" />
      ) : (
        <div className="post-card-placeholder" aria-hidden="true">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </div>
      )}

      <header className="post-card-header">
        <div className="card-header-top">
          <div className="post-card-badges">
            <span className={`badge ${isLost ? "badge-lost" : "badge-found"}`}>
              {post.type}
            </span>
            {post.status === "RESOLVED" && (
              <span className="badge badge-resolved">RESOLVED</span>
            )}
          </div>
          <button
            type="button"
            className={`bookmark-btn ${saved ? "is-saved" : ""}`}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${post.title} from saved` : `Save ${post.title}`}
            onClick={() => toggleSaved(post)}
          >
            {saved ? "★ Saved" : "☆ Save"}
          </button>
        </div>
        <h3 className="post-card-title">
          <Link to={`/posts/${post._id}`} className="card-link">
            {post.title}
          </Link>
        </h3>
      </header>

      <ul className="post-card-meta">
        <li>
          <strong>Category:</strong>{" "}
          {post.category === "Other" && post.customCategory
            ? `Other (${post.customCategory})`
            : post.category}
        </li>
        <li>
          <strong>Location:</strong> {post.location}
        </li>
        <li>
          <strong>Date:</strong> {formatDate(post.date)}
        </li>
      </ul>

      {footerActions && (
        <footer className="post-card-footer">{footerActions}</footer>
      )}
    </motion.article>
  );
}
