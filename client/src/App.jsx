import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { SavedProvider } from "./context/SavedContext";
import CreatePost from "./pages/CreatePost";
import EditPost from "./pages/EditPost";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyPosts from "./pages/MyPosts";
import NotFound from "./pages/NotFound";
import PostDetail from "./pages/PostDetail";
import Register from "./pages/Register";
import SavedPosts from "./pages/SavedPosts";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <SavedProvider>
          <BrowserRouter>
            <div className="app-shell">
              <Navbar />
              <main className="container main-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/lost" element={<Home presetType="LOST" />} />
                  <Route path="/found" element={<Home presetType="FOUND" />} />
                  <Route
                    path="/resolved"
                    element={<Home presetStatus="RESOLVED" />}
                  />
                  <Route path="/saved" element={<SavedPosts />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route
                    path="/posts/new"
                    element={
                      <ProtectedRoute>
                        <CreatePost />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/posts/:id" element={<PostDetail />} />
                  <Route
                    path="/posts/:id/edit"
                    element={
                      <ProtectedRoute>
                        <EditPost />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-posts"
                    element={
                      <ProtectedRoute>
                        <MyPosts />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <footer className="app-footer">
                <div className="container">
                  LOST N FOUND &mdash; Campus Community Board
                </div>
              </footer>
            </div>
          </BrowserRouter>
        </SavedProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
