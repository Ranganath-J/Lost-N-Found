import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSaved } from "../context/SavedContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { savedPosts } = useSaved();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span aria-hidden="true">🔎</span>
          <span>LOST N FOUND</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/" end className="nav-link">
            Board
          </NavLink>
          <NavLink to="/lost" className="nav-link">
            Lost
          </NavLink>
          <NavLink to="/found" className="nav-link">
            Found
          </NavLink>
          <NavLink to="/resolved" className="nav-link">
            Resolved
          </NavLink>
          <NavLink to="/saved" className="nav-link">
            Saved ({savedPosts.length})
          </NavLink>

          <Link to="/posts/new" className="btn btn-primary">
            + Report Item
          </Link>

          {user ? (
            <>
              <NavLink to="/my-posts" className="nav-link">
                My Posts
              </NavLink>
              <span className="nav-user">Hi, {user.name}</span>
              <button type="button" className="btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="nav-link">
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
