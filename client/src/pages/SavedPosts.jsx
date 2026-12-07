import { useEffect } from "react";
import { Link } from "react-router-dom";
import PostCard from "../components/PostCard";
import { useSaved } from "../context/SavedContext";

export default function SavedPosts() {
  const { savedPosts, clearSaved } = useSaved();

  useEffect(() => {
    document.title = "Saved Items | LOST N FOUND";
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Saved Watchlist ({savedPosts.length})</h1>
          <p className="page-subtitle">
            Items you bookmarked to keep track of or follow up on.
          </p>
        </div>
        {savedPosts.length > 0 && (
          <button type="button" className="btn btn-danger" onClick={clearSaved}>
            Clear Watchlist
          </button>
        )}
      </div>

      {savedPosts.length === 0 ? (
        <div className="empty-state">
          <h2>No saved items yet</h2>
          <p>
            Click &ldquo;Save&rdquo; on any lost or found card to add it to your
            watchlist.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Board
          </Link>
        </div>
      ) : (
        <div className="posts-grid">
          {savedPosts.map((post, idx) => (
            <PostCard key={post._id} post={post} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
