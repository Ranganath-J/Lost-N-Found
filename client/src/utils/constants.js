// Keep in sync with server/models/Post.js CATEGORIES
export const CATEGORIES = [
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

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Return today's date as YYYY-MM-DD in local time for <input type="date" max=...>
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDate(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Convert ISO date string into YYYY-MM-DD for prefilling <input type="date">
export function toDateInputValue(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toISOString().split("T")[0];
}

// Resolve relative server paths (like /seed-images/... or /uploads/...) to the backend origin
export function getImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://") || imageUrl.startsWith("blob:")) {
    return imageUrl;
  }
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const origin = apiUrl.replace(/\/api\/?$/, "");
  return `${origin}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}
