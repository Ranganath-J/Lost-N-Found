import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import PostForm from "../components/PostForm";

export default function CreatePost() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const typeParam = searchParams.get("type")?.toUpperCase();
  const defaultType =
    typeParam === "LOST" || typeParam === "FOUND" ? typeParam : "LOST";

  useEffect(() => {
    document.title = "Report Item | LOST N FOUND";
  }, []);

  async function handleCreate(formData) {
    setSubmitting(true);
    setServerError("");

    try {
      const res = await api.post("/posts", formData);
      navigate(`/posts/${res.data.post._id}`);
    } catch (err) {
      setServerError(
        err.response?.data?.message || "Could not create post. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div
        className="page-header"
        style={{ maxWidth: 680, marginInline: "auto" }}
      >
        <div>
          <h1>Report Lost or Found Item</h1>
          <p className="page-subtitle">
            Add clear details and a photo so other students can recognize it.
          </p>
        </div>
      </div>

      <PostForm
        key={defaultType}
        initialData={{ type: defaultType }}
        submitLabel="Publish Post"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleCreate}
      />
    </div>
  );
}
