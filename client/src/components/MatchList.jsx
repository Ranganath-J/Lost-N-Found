import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useReducedMotion } from "framer-motion";
import { formatDate, getImageUrl } from "../utils/constants";

// Animates match percentage smoothly from 0% up to target score
function CountUpScore({ target }) {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(
    prefersReducedMotion ? target : 0
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(target);
      return;
    }

    const controls = animate(0, target, {
      duration: 0.75,
      ease: "easeOut",
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
    });

    return () => controls.stop();
  }, [target, prefersReducedMotion]);

  return <span className="badge badge-score">{displayValue}% match</span>;
}

export default function MatchList({ matches }) {
  // Hide the entire section when there are no likely matches
  if (!matches || matches.length === 0) {
    return null;
  }

  return (
    <section className="matches-section" aria-labelledby="matches-heading">
      <h2 id="matches-heading">Possible Matches</h2>
      <p className="page-subtitle">
        Open posts of the opposite type ranked by description, category,
        location, and date similarity.
      </p>

      <div className="posts-grid" style={{ marginTop: "1rem" }}>
        {matches.map(({ post, score, reasons }, idx) => (
          <motion.article
            key={post._id}
            className="post-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.06 }}
          >
            {post.imageUrl ? (
              <img
                src={getImageUrl(post.imageUrl)}
                alt={post.title}
                loading="lazy"
              />
            ) : (
              <div className="post-card-placeholder" aria-hidden="true">
                <svg
                  width="40"
                  height="40"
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
              <div className="post-card-badges">
                <span
                  className={`badge ${
                    post.type === "LOST" ? "badge-lost" : "badge-found"
                  }`}
                >
                  {post.type}
                </span>
                <CountUpScore target={score} />
              </div>
              <h3 className="post-card-title">
                <Link to={`/posts/${post._id}`} className="card-link">
                  {post.title}
                </Link>
              </h3>
            </header>

            <ul className="post-card-meta">
              <li>
                <strong>Location:</strong> {post.location}
              </li>
              <li>
                <strong>Date:</strong> {formatDate(post.date)}
              </li>
              {reasons.length > 0 && (
                <li>
                  <strong>Why it matched:</strong>
                  <ul className="match-reasons">
                    {reasons.map((reason, reasonIdx) => (
                      <li key={reasonIdx}>{reason}</li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
