import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectByRole = (role) => {
    if (role === "SELLER") {
      navigate("/seller");
      return;
    }

    if (role === "SUPPORT_AGENT") {
      navigate("/support");
      return;
    }

    navigate("/products");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await login(form.email, form.password);
      redirectByRole(result.user.role);
    } catch (err) {
      setError("Invalid email or password. Please register first if you are a new customer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand-box">
          <h1>ShopNexus Pro</h1>
          <p>
            Login as Customer, Seller, Support Agent or Admin and access your role-based dashboard.
          </p>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card glass-card">
          <h2>Welcome Back</h2>
          <p className="auth-subtitle">Login to continue</p>

          {error && <p className="error">{error}</p>}

          <form onSubmit={handleSubmit}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />

            <button className="primary-btn full-width" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <div className="demo-box">
            <h4>Demo Login</h4>
            <p>Seller: seller@gmail.com / seller123</p>
            <p>Support: support@gmail.com / support123</p>
            <p>Customer: customer@gmail.com / customer123</p>
          </div>

          <p className="auth-footer">
            New customer? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
