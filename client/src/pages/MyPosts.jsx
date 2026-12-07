import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import ConfirmDialog from "../components/ConfirmDialog";
import Loader from "../components/Loader";
import PostCard from "../components/PostCard";

export default function MyPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = "My Posts | LOST N FOUND";
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchMyPosts() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/posts/mine");
        if (!ignore) {
          setPosts(res.data.posts);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Could not load your posts."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyPosts();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleStatusToggle(postId, action) {
    setError("");
    setFeedback("");
    try {
      const res = await api.patch(`/posts/${postId}/${action}`);
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? res.data.post : p))
      );
      setFeedback(
        action === "resolve"
          ? "Post marked as resolved."
          : "Post reopened."
      );
    } catch (err) {
      setError(
        err.response?.data?.message || `Could not ${action} post.`
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    setFeedback("");

    try {
      await api.delete(`/posts/${deleteTarget._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
      setFeedback("Post deleted.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete post.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Posts</h1>
          <p className="page-subtitle">
            Manage, edit, resolve, reopen, or check matches for your reports.
          </p>
        </div>
        <Link to="/posts/new" className="btn btn-primary">
          + Report Item
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      {loading ? (
        <Loader message="Loading your posts..." />
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h2>You haven&apos;t posted any items yet</h2>
          <p>Report a lost or found item on campus to get started.</p>
          <Link to="/posts/new" className="btn btn-primary">
            Report an Item
          </Link>
        </div>
      ) : (
        <div className="posts-grid">
          {posts.map((post, idx) => (
            <PostCard
              key={post._id}
              post={post}
              index={idx}
              footerActions={
                <>
                  <Link
                    to={`/posts/${post._id}/edit`}
                    className="btn btn-sm"
                  >
                    Edit
                  </Link>
                  {post.status === "OPEN" ? (
                    <>
                      <Link
                        to={`/posts/${post._id}#matches-heading`}
                        className="btn btn-sm"
                      >
                        Matches
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() =>
                          handleStatusToggle(post._id, "resolve")
                        }
                      >
                        Resolve
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleStatusToggle(post._id, "reopen")}
                    >
                      Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setDeleteTarget(post)}
                  >
                    Delete
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this post?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"?`
            : "Permanently delete this post?"
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
