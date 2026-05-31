import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    email: "",
    username: "",
    full_name: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      await register(form);
      setMessage("Registration successful. Please login with same email and password.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      const apiError =
        err?.response?.data?.email?.[0] ||
        err?.response?.data?.username?.[0] ||
        "Registration failed. Please check your details.";
      setError(apiError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left register-bg">
        <div className="auth-brand-box">
          <h1>Start Shopping</h1>
          <p>
            Register once, login securely, add products to cart and track your orders easily.
          </p>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card glass-card">
          <h2>Create Account</h2>
          <p className="auth-subtitle">Register as a customer</p>

          {message && <p className="success">{message}</p>}
          {error && <p className="error">{error}</p>}

          <form onSubmit={handleSubmit}>
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter full name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />

            <label>Username</label>
            <input
              type="text"
              placeholder="Choose username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Create password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />

            <button className="primary-btn full-width" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Register"}
            </button>
          </form>

          <p className="auth-footer">
            Already registered? <Link to="/login">Login here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
