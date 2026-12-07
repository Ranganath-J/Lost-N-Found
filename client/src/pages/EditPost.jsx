import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import Loader from "../components/Loader";
import PostForm from "../components/PostForm";
import { useAuth } from "../context/AuthContext";

export default function EditPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    document.title = "Edit Post | LOST N FOUND";
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchPost() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await api.get(`/posts/${id}`);
        if (!ignore) {
          setPost(res.data.post);
        }
      } catch (err) {
        if (!ignore) {
          setLoadError(err.response?.data?.message || "Post not found.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchPost();
    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleUpdate(formData) {
    setSubmitting(true);
    setServerError("");

    try {
      await api.put(`/posts/${id}`, formData);
      navigate(`/posts/${id}`);
    } catch (err) {
      setServerError(
        err.response?.data?.message || "Could not update post. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <Loader message="Loading post..." />;
  }

  if (loadError || !post) {
    return (
      <div className="empty-state">
        <h2>{loadError || "Post not found"}</h2>
        <Link to="/" className="btn">
          Back to Home
        </Link>
      </div>
    );
  }

  if (user && post.user && post.user._id !== user._id) {
    return (
      <div className="empty-state">
        <h2>Not authorized</h2>
        <p>You can only edit your own posts.</p>
        <Link to={`/posts/${id}`} className="btn">
          Back to Post
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ maxWidth: 680, marginInline: "auto" }}>
        <div>
          <h1>Edit Post</h1>
          <p className="page-subtitle">Update item details or replace photo.</p>
        </div>
        <Link to={`/posts/${id}`} className="btn">
          Cancel
        </Link>
      </div>

      <PostForm
        initialData={post}
        submitLabel="Save Changes"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleUpdate}
      />
    </div>
  );
}
