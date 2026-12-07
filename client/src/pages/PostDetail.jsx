import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import ConfirmDialog from "../components/ConfirmDialog";
import Loader from "../components/Loader";
import MatchList from "../components/MatchList";
import { useAuth } from "../context/AuthContext";
import { useSaved } from "../context/SavedContext";
import { formatDate, getImageUrl } from "../utils/constants";

function buildMailtoHref(post) {
  const email = post?.user?.email;
  if (!email) return "";
  const subject = `[LOST N FOUND] Regarding your ${post.type} item: ${post.title}`;
  const body = [
    `Hi ${post.user?.name || "there"},`,
    "",
    `I saw your ${post.type.toLowerCase()} post "${post.title}" (${post.location}) on Lost N Found.`,
    "",
  ].join("\n");
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildTelHref(phone) {
  if (!phone) return "";
  const trimmed = String(phone).trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isSaved, toggleSaved } = useSaved();

  const [post, setPost] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [showContact, setShowContact] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedContact, setCopiedContact] = useState("");
  const copyTimerRef = useRef(null);

  const [statusBusy, setStatusBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Sighting / claim notes state
  const [commentText, setCommentText] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchDetailAndMatches() {
      setLoading(true);
      setError("");
      setShowContact(false);

      try {
        const [postRes, matchesRes] = await Promise.all([
          api.get(`/posts/${id}`),
          api.get(`/posts/${id}/matches`),
        ]);

        if (!ignore) {
          setPost(postRes.data.post);
          setMatches(matchesRes.data.matches || []);
          document.title = `${postRes.data.post.title} | LOST N FOUND`;
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Could not load this post.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchDetailAndMatches();
    return () => {
      ignore = true;
    };
  }, [id, user]);

  useEffect(() => {
    return () => clearTimeout(copyTimerRef.current);
  }, []);

  async function handleStatusChange(action) {
    setStatusBusy(true);
    setActionError("");
    try {
      const res = await api.patch(`/posts/${id}/${action}`);
      setPost((prev) => ({ ...prev, status: res.data.post.status }));
    } catch (err) {
      setActionError(
        err.response?.data?.message || `Failed to ${action} post.`
      );
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setActionError("");
    try {
      await api.delete(`/posts/${id}`);
      setConfirmDeleteOpen(false);
      navigate("/my-posts", { replace: true });
    } catch (err) {
      setConfirmDeleteOpen(false);
      setActionError(err.response?.data?.message || "Failed to delete post.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setActionError("Could not copy link in this browser.");
    }
  }

  async function handleCopyContact(field, value) {
    if (!value) return;
    clearTimeout(copyTimerRef.current);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(field);
    } catch {
      setCopiedContact(`${field}-error`);
    }
    copyTimerRef.current = setTimeout(() => setCopiedContact(""), 2000);
  }

  async function handleAddComment(e) {
    e.preventDefault();
    setCommentError("");
    if (!commentText.trim()) return;

    setCommentBusy(true);
    try {
      const res = await api.post(`/posts/${id}/comments`, {
        text: commentText.trim(),
      });
      setPost((prev) => ({ ...prev, comments: res.data.comments }));
      setCommentText("");
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Could not post note. Please try again."
      );
    } finally {
      setCommentBusy(false);
    }
  }

  async function handleDeleteComment(commentId) {
    setCommentError("");
    try {
      const res = await api.delete(`/posts/${id}/comments/${commentId}`);
      setPost((prev) => ({ ...prev, comments: res.data.comments }));
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Could not delete note."
      );
    }
  }

  if (loading) {
    return <Loader message="Loading item details..." />;
  }

  if (error || !post) {
    return (
      <div className="empty-state">
        <h2>{error || "Post not found"}</h2>
        <Link to="/" className="btn">
          Back to Home
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && post.user && user._id === post.user._id);
  const isLost = post.type === "LOST";
  const comments = post.comments || [];
  const saved = isSaved(post._id);
  const mailtoHref = buildMailtoHref(post);
  const telHref = buildTelHref(post.user?.phone);

  return (
    <div>
      <div className="detail-toolbar no-print">
        <Link to={isLost ? "/lost" : "/found"} className="btn">
          ← Back to {isLost ? "Lost" : "Found"} Items
        </Link>
        <div className="detail-toolbar-right">
          <button
            type="button"
            className={`btn ${saved ? "btn-success" : ""}`}
            aria-pressed={saved}
            onClick={() => toggleSaved(post)}
          >
            {saved ? "★ Saved" : "☆ Save"}
          </button>
          <button type="button" className="btn" onClick={handleCopyLink}>
            {copiedLink ? "Link Copied!" : "Copy Share Link"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => window.print()}
          >
            Print Notice Flyer
          </button>
        </div>
      </div>

      {actionError && (
        <div className="alert alert-error no-print" role="alert">
          {actionError}
        </div>
      )}

      <div className="card-panel printable-flyer">
        <div className="detail-layout">
          <div>
            {post.imageUrl ? (
              <img
                src={getImageUrl(post.imageUrl)}
                alt={post.title}
                className="detail-image"
              />
            ) : (
              <div
                className="post-card-placeholder"
                style={{ borderRadius: "10px", minHeight: "240px" }}
                aria-hidden="true"
              >
                <span>No photo uploaded</span>
              </div>
            )}
          </div>

          <div>
            <div className="post-card-badges" style={{ marginBottom: "0.6rem" }}>
              <span className={`badge ${isLost ? "badge-lost" : "badge-found"}`}>
                {post.type}
              </span>
              {post.status === "RESOLVED" && (
                <span className="badge badge-resolved">RESOLVED</span>
              )}
            </div>

            <h1 style={{ margin: "0 0 0.75rem" }}>{post.title}</h1>
            <p style={{ whiteSpace: "pre-line", marginTop: 0 }}>
              {post.description}
            </p>

            <dl className="detail-meta">
              <dt>Category</dt>
              <dd>
                {post.category === "Other" && post.customCategory
                  ? `Other — ${post.customCategory}`
                  : post.category}
              </dd>

              <dt>Location</dt>
              <dd>{post.location}</dd>

              <dt>Date</dt>
              <dd>{formatDate(post.date)}</dd>

              <dt>Posted by</dt>
              <dd>{post.user?.name || "Student"}</dd>

              <dt>Status</dt>
              <dd>{post.status}</dd>
            </dl>

            {/* Contact details: protected behind login */}
            <div className="no-print">
              {!user ? (
                <div className="contact-box">
                  <p style={{ margin: "0 0 0.65rem" }}>
                    Log in with your student account to view poster contact
                    details.
                  </p>
                  <Link
                    to="/login"
                    state={{ from: location.pathname }}
                    className="btn btn-primary"
                  >
                    Log in to view contact details
                  </Link>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    aria-expanded={showContact}
                    onClick={() => setShowContact((prev) => !prev)}
                  >
                    {showContact ? "Hide Contact Info" : "Contact Poster"}
                  </button>

                  {showContact && (
                    <div className="contact-box">
                      {post.user?.email && (
                        <div className="contact-row">
                          <div className="contact-row-info">
                            <strong>Email:</strong>{" "}
                            <a href={mailtoHref}>{post.user.email}</a>
                          </div>
                          <div className="contact-actions">
                            <a href={mailtoHref} className="btn btn-primary btn-sm">
                              Send Email
                            </a>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() =>
                                handleCopyContact("email", post.user.email)
                              }
                            >
                              Copy Email
                            </button>
                            <span className="contact-copy-status" role="status">
                              {copiedContact === "email"
                                ? "Copied"
                                : copiedContact === "email-error"
                                  ? "Copy failed"
                                  : ""}
                            </span>
                          </div>
                        </div>
                      )}
                      {telHref && (
                        <div className="contact-row">
                          <div className="contact-row-info">
                            <strong>Phone:</strong>{" "}
                            <a href={telHref}>{post.user.phone}</a>
                          </div>
                          <div className="contact-actions">
                            <a href={telHref} className="btn btn-primary btn-sm">
                              Call Now
                            </a>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() =>
                                handleCopyContact("phone", post.user.phone)
                              }
                            >
                              Copy Phone
                            </button>
                            <span className="contact-copy-status" role="status">
                              {copiedContact === "phone"
                                ? "Copied"
                                : copiedContact === "phone-error"
                                  ? "Copy failed"
                                  : ""}
                            </span>
                          </div>
                        </div>
                      )}
                      {!post.user?.email && !telHref && (
                        <p className="contact-empty">
                          No contact details provided by poster.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Owner actions */}
              {isOwner && (
                <div className="detail-actions">
                  <Link to={`/posts/${post._id}/edit`} className="btn">
                    Edit
                  </Link>
                  {post.status === "OPEN" ? (
                    <button
                      type="button"
                      className="btn btn-success"
                      disabled={statusBusy}
                      onClick={() => handleStatusChange("resolve")}
                    >
                      {statusBusy ? "Updating..." : "Mark as Resolved"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn"
                      disabled={statusBusy}
                      onClick={() => handleStatusChange("reopen")}
                    >
                      {statusBusy ? "Updating..." : "Reopen Post"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Public Sightings & Claim Notes */}
      <section
        className="comments-section no-print"
        aria-labelledby="notes-heading"
      >
        <h2 id="notes-heading">Sightings &amp; Claim Notes ({comments.length})</h2>
        <p className="page-subtitle">
          Leave a quick tip if you spotted this item or dropped it at security.
        </p>

        {commentError && (
          <div className="alert alert-error" role="alert">
            {commentError}
          </div>
        )}

        {user ? (
          <form className="comment-form" onSubmit={handleAddComment}>
            <label htmlFor="comment-input" className="visually-hidden">
              Add a sighting note
            </label>
            <input
              id="comment-input"
              type="text"
              className="form-control"
              maxLength={400}
              required
              placeholder="e.g. Saw this near Block B security desk at 2 PM..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={commentBusy}
            >
              {commentBusy ? "Posting..." : "Post Note"}
            </button>
          </form>
        ) : (
          <div className="contact-box" style={{ marginBottom: "1rem" }}>
            <Link
              to="/login"
              state={{ from: location.pathname }}
            >
              Log in
            </Link>{" "}
            to leave a sighting note or claim update.
          </div>
        )}

        {comments.length === 0 ? (
          <p className="form-hint">No sighting notes yet.</p>
        ) : (
          <ul className="comments-list">
            {comments.map((c) => {
              const canDelete =
                user &&
                (isOwner ||
                  (c.user && c.user._id === user._id));
              return (
                <li key={c._id} className="comment-card">
                  <div className="comment-meta">
                    <strong>{c.user?.name || "Student"}</strong>
                    <span>{formatDate(c.createdAt)}</span>
                  </div>
                  <p className="comment-text">{c.text}</p>
                  {canDelete && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteComment(c._id)}
                    >
                      Delete
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="no-print">
        <MatchList matches={matches} />
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this post?"
        message="This will permanently remove the post and its uploaded photo."
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
