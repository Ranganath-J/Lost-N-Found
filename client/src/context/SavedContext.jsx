import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "campus_saved_posts";
const SavedContext = createContext(null);

export function SavedProvider({ children }) {
  const [savedPosts, setSavedPosts] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPosts));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPosts]);

  function isSaved(postId) {
    return savedPosts.some((p) => p._id === postId);
  }

  function toggleSaved(post) {
    setSavedPosts((prev) => {
      if (prev.some((p) => p._id === post._id)) {
        return prev.filter((p) => p._id !== post._id);
      }
      // Store lightweight card data so Saved page loads instantly
      return [
        {
          _id: post._id,
          type: post.type,
          title: post.title,
          category: post.category,
          customCategory: post.customCategory || "",
          location: post.location,
          date: post.date,
          status: post.status,
          imageUrl: post.imageUrl || "",
        },
        ...prev,
      ];
    });
  }

  function clearSaved() {
    setSavedPosts([]);
  }

  return (
    <SavedContext.Provider
      value={{ savedPosts, isSaved, toggleSaved, clearSaved }}
    >
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  return useContext(SavedContext);
}
