import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Register | LOST N FOUND";
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, phone, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card-panel auth-panel">
      <h1>Register</h1>
      <p className="page-subtitle" style={{ marginBottom: "1.25rem" }}>
        Create your student account to post lost or found items.
      </p>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="reg-name">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            className="form-control"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-email">
            College Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            className="form-control"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-phone">Phone Number (optional)</label>
          <span id="phone-hint" className="form-hint">
            Shown on your posts only if you choose Phone or Both as contact
            preference.
          </span>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            className="form-control"
            autoComplete="tel"
            aria-describedby="phone-hint"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="reg-password">
            Password <span aria-hidden="true">*</span>
          </label>
          <span id="pw-hint" className="form-hint">
            At least 6 characters.
          </span>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="form-control"
              autoComplete="new-password"
              minLength={6}
              required
              aria-describedby="pw-hint"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={submitting}
        >
          {submitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p style={{ marginTop: "1rem", marginBottom: 0 }}>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
}
