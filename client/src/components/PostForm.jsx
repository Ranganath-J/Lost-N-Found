import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ALLOWED_IMAGE_TYPES,
  CATEGORIES,
  getImageUrl,
  getTodayDateString,
  MAX_IMAGE_SIZE_BYTES,
  toDateInputValue,
} from "../utils/constants";

export default function PostForm({
  initialData = null,
  submitLabel = "Publish Post",
  submitting = false,
  serverError = "",
  onSubmit,
}) {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [type, setType] = useState(initialData?.type || "LOST");
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(
    initialData?.description || ""
  );
  const [category, setCategory] = useState(
    initialData?.category || CATEGORIES[0]
  );
  const [customCategory, setCustomCategory] = useState(
    initialData?.customCategory || ""
  );
  const [location, setLocation] = useState(initialData?.location || "");
  const [date, setDate] = useState(
    initialData?.date ? toDateInputValue(initialData.date) : today
  );
  const [contactPreference, setContactPreference] = useState(
    initialData?.contactPreference || "EMAIL"
  );
  const [contactEmail, setContactEmail] = useState(
    initialData?.contactEmail || initialData?.user?.email || user?.email || ""
  );
  const [contactPhone, setContactPhone] = useState(
    initialData?.contactPhone || initialData?.user?.phone || user?.phone || ""
  );
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(
    getImageUrl(initialData?.imageUrl || "")
  );
  const [error, setError] = useState("");

  // Revoke object URL when image preview changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      setPreviewUrl(getImageUrl(initialData?.imageUrl || ""));
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Image file size must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!title.trim() || !description.trim() || !location.trim() || !date) {
      setError("Please fill in all required fields.");
      return;
    }

    if (category === "Other" && !customCategory.trim()) {
      setError(
        `Please specify what item was ${type === "LOST" ? "lost" : "found"}.`
      );
      return;
    }

    if (
      (contactPreference === "EMAIL" || contactPreference === "BOTH") &&
      !contactEmail.trim()
    ) {
      setError("Please enter a contact email address.");
      return;
    }

    if (
      (contactPreference === "PHONE" || contactPreference === "BOTH") &&
      !contactPhone.trim()
    ) {
      setError("Please enter a contact phone number.");
      return;
    }

    if (date > today) {
      setError("Date cannot be in the future.");
      return;
    }

    const formData = new FormData();
    formData.append("type", type);
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("category", category);
    formData.append(
      "customCategory",
      category === "Other" ? customCategory.trim() : ""
    );
    formData.append("location", location.trim());
    formData.append("date", date);
    formData.append("contactPreference", contactPreference);
    formData.append(
      "contactEmail",
      contactPreference === "EMAIL" || contactPreference === "BOTH"
        ? contactEmail.trim()
        : ""
    );
    formData.append(
      "contactPhone",
      contactPreference === "PHONE" || contactPreference === "BOTH"
        ? contactPhone.trim()
        : ""
    );
    if (imageFile) {
      formData.append("image", imageFile);
    }

    onSubmit(formData);
  }

  const displayError = error || serverError;
  const showEmailInput =
    contactPreference === "EMAIL" || contactPreference === "BOTH";
  const showPhoneInput =
    contactPreference === "PHONE" || contactPreference === "BOTH";

  return (
    <form className="card-panel form-panel" onSubmit={handleSubmit}>
      {displayError && (
        <div className="alert alert-error" role="alert">
          {displayError}
        </div>
      )}

      <fieldset className="fieldset-group">
        <legend>Post Type</legend>
        <div className="radio-row">
          <label className="radio-option">
            <input
              type="radio"
              name="type"
              value="LOST"
              checked={type === "LOST"}
              onChange={(e) => setType(e.target.value)}
            />
            <span>Lost Item</span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="type"
              value="FOUND"
              checked={type === "FOUND"}
              onChange={(e) => setType(e.target.value)}
            />
            <span>Found Item</span>
          </label>
        </div>
      </fieldset>

      <div className="form-group">
        <label htmlFor="post-title">
          Title <span aria-hidden="true">*</span>
        </label>
        <span id="title-hint" className="form-hint">
          Short summary up to 80 characters ({title.length}/80).
        </span>
        <input
          id="post-title"
          name="title"
          type="text"
          className="form-control"
          required
          maxLength={80}
          aria-describedby="title-hint"
          placeholder="e.g. Black leather wallet"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="post-description">
          Description <span aria-hidden="true">*</span>
        </label>
        <span id="desc-hint" className="form-hint">
          Include color, brand, or distinguishing marks (max 1000 characters).
        </span>
        <textarea
          id="post-description"
          name="description"
          className="form-control"
          required
          maxLength={1000}
          aria-describedby="desc-hint"
          placeholder="Describe the item and where exactly you lost or found it..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="post-category">
            Category <span aria-hidden="true">*</span>
          </label>
          <select
            id="post-category"
            name="category"
            className="form-control"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="post-date">
            Date Lost / Found <span aria-hidden="true">*</span>
          </label>
          <input
            id="post-date"
            name="date"
            type="date"
            className="form-control"
            required
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {category === "Other" && (
        <div className="form-group">
          <label htmlFor="post-custom-category">
            Specify {type === "LOST" ? "Lost" : "Found"} Item Type{" "}
            <span aria-hidden="true">*</span>
          </label>
          <span id="custom-cat-hint" className="form-hint">
            Tell others what kind of item this is since it isn&apos;t in the
            list above.
          </span>
          <input
            id="post-custom-category"
            name="customCategory"
            type="text"
            className="form-control"
            required
            maxLength={50}
            aria-describedby="custom-cat-hint"
            placeholder="e.g. Anime Poster, Umbrella, Tripod, Lab Coat"
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
          />
        </div>
      )}

      <div className="form-group">
        <label htmlFor="post-location">
          Campus Location <span aria-hidden="true">*</span>
        </label>
        <input
          id="post-location"
          name="location"
          type="text"
          className="form-control"
          required
          maxLength={100}
          placeholder="e.g. Main Canteen, Library 2nd Floor, Block A"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>

      <fieldset className="fieldset-group">
        <legend>Contact Preference</legend>
        <div className="radio-row">
          <label className="radio-option">
            <input
              type="radio"
              name="contactPreference"
              value="EMAIL"
              checked={contactPreference === "EMAIL"}
              onChange={(e) => setContactPreference(e.target.value)}
            />
            <span>Email</span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="contactPreference"
              value="PHONE"
              checked={contactPreference === "PHONE"}
              onChange={(e) => setContactPreference(e.target.value)}
            />
            <span>Phone</span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="contactPreference"
              value="BOTH"
              checked={contactPreference === "BOTH"}
              onChange={(e) => setContactPreference(e.target.value)}
            />
            <span>Both</span>
          </label>
        </div>

        {(showEmailInput || showPhoneInput) && (
          <div className="form-row" style={{ marginTop: "0.75rem" }}>
            {showEmailInput && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="post-contact-email">
                  Contact Email <span aria-hidden="true">*</span>
                </label>
                <input
                  id="post-contact-email"
                  name="contactEmail"
                  type="email"
                  className="form-control"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  placeholder="you@campus.edu"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
            )}

            {showPhoneInput && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="post-contact-phone">
                  Contact Phone <span aria-hidden="true">*</span>
                </label>
                <input
                  id="post-contact-phone"
                  name="contactPhone"
                  type="tel"
                  className="form-control"
                  autoComplete="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
      </fieldset>

      <div className="form-group">
        <label htmlFor="post-image">Photo (optional, recommended)</label>
        <span id="image-hint" className="form-hint">
          JPG, PNG, or WEBP up to 5 MB.
        </span>
        <input
          id="post-image"
          name="image"
          type="file"
          className="form-control"
          accept="image/jpeg,image/png,image/webp"
          aria-describedby="image-hint"
          onChange={handleFileChange}
        />
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Selected item preview"
            className="image-preview"
          />
        )}
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={submitting}
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
