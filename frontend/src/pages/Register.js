import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../assets/logo.png";
import Toast from "../components/Toast";
import { ButtonLoader } from "../components/Loading";
import { apiUrl } from "../config/api";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("client");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const register = async (e) => {
    e.preventDefault();
    
    if (!name || !email || !password) {
      showToast("Please fill in all fields", "error");
      return;
    }

    if (password.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(apiUrl("/api/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await res.json();

      if (data.message === "Registered successfully") {
        showToast("Registration successful! Setting up your profile...", "success");
        
        // Auto-login the new user
        setTimeout(async () => {
          try {
            const loginRes = await fetch(apiUrl("/api/login"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password })
            });
            const loginData = await loginRes.json();
            
            if (loginData.token) {
              localStorage.setItem("token", loginData.token);
              localStorage.setItem("user", JSON.stringify(loginData.user));
              // New users always go to profile setup
              navigate("/profile-setup");
            } else {
              navigate("/login");
            }
          } catch (error) {
            navigate("/login");
          }
        }, 1000);
      } else {
        showToast(data.message || "Registration failed", "error");
      }
    } catch (error) {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      
      <div className="auth-page upwork-auth">
        <div className="upwork-card fade-in-up">
          <div className="auth-brand">
            <img className="auth-logo" src={logo} alt="FreelanceFinder logo" />
          </div>
          <h2>Join as a client or freelancer</h2>

          <div className="role-grid">
            <button
              type="button"
              className={`role-card ${role === "client" ? "active" : ""}`}
              onClick={() => setRole("client")}
            >
              <div className="role-icon">🧑‍💼</div>
              <div className="role-text">I'm a client, hiring for a project</div>
              <div className="role-check"></div>
            </button>
            <button
              type="button"
              className={`role-card ${role === "freelancer" ? "active" : ""}`}
              onClick={() => setRole("freelancer")}
            >
              <div className="role-icon">🧑‍💻</div>
              <div className="role-text">I'm a freelancer, looking for work</div>
              <div className="role-check"></div>
            </button>
          </div>

          <form className="upwork-form" onSubmit={register}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Create a strong password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength="6"
              />
            </div>

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? <ButtonLoader /> : "Create Account"}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Log In</Link>
          </p>
        </div>
      </div>
    </>
  );
}

export default Register;
