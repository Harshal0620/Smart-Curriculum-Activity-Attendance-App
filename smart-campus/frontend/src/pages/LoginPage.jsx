import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const getAuthErrorMessage = (err, fallbackMessage) => {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }

  if (err?.code === "ERR_NETWORK") {
    return "Cannot reach backend API. Check backend server and CORS settings.";
  }

  return fallbackMessage;
};

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login(form);
      const fallback = user.role === "teacher" ? "/teacher/dashboard" : "/student/dashboard";
      const redirectPath = location.state?.from?.pathname || fallback;
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <h1>Smart Campus</h1>
        <p className="muted">Sign in to continue</p>

        {error ? <p className="error-text">{error}</p> : null}

        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={onChange}
            required
            placeholder="you@example.com"
          />
        </label>

        <label>
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={onChange}
            required
            placeholder="********"
          />
        </label>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>

        <p className="muted">
          New here? <Link to="/register">Create account</Link>
        </p>
      </form>
    </div>
  );
};

export default LoginPage;
