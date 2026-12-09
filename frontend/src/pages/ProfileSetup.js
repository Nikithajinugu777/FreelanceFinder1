import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import Toast from "../components/Toast";
import { ButtonLoader } from "../components/Loading";
import { apiUrl } from "../config/api";

function ProfileSetup() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [profile, setProfile] = useState({
    yearsOfExperience: "",
    skills: "",
    location: "",
    availability: "",
    bio: ""
  });
  const [avatarFile, setAvatarFile] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const questions = [
    {
      id: "yearsOfExperience",
      label: "How many years of experience do you have?",
      placeholder: "e.g., 5 years, 2 years, Fresher",
      type: "text"
    },
    {
      id: "skills",
      label: "What are your main skills?",
      placeholder: "e.g., React, Node.js, Python, Design",
      type: "text"
    },
    {
      id: "location",
      label: "Where are you located?",
      placeholder: "e.g., New York, USA or Remote",
      type: "text"
    },
    {
      id: "availability",
      label: "What is your availability?",
      placeholder: "e.g., Full-time, Part-time, Weekends",
      type: "text"
    },
    {
      id: "bio",
      label: "Tell us about yourself",
      placeholder: "Brief bio about your work and interests",
      type: "textarea"
    }
  ];

  const handleNext = () => {
    const currentQuestion = questions[currentStep - 1];
    if (!profile[currentQuestion.id]) {
      showToast("Please answer this question before continuing", "error");
      return;
    }
    if (currentStep < questions.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const currentQuestion = questions[currentStep - 1];
    if (!profile[currentQuestion.id]) {
      showToast("Please answer this question before continuing", "error");
      return;
    }

    try {
      setLoading(true);

      // If an avatar file was selected, upload it first
      if (avatarFile) {
        const fd = new FormData();
        fd.append("avatar", avatarFile);
        const avatarRes = await fetch(apiUrl("/api/profile/avatar"), {
          method: "POST",
          headers: { "Authorization": token },
          body: fd
        });
        const avatarData = await avatarRes.json();
        if (!avatarRes.ok && !avatarData.avatar) {
          showToast(avatarData.message || "Avatar upload failed", "error");
          setLoading(false);
          return;
        }
        // include avatar in profile (backend stores avatar separately)
      }

      // convert skills string to array (comma-separated)
      const payload = { ...profile };
      if (typeof profile.skills === "string") {
        payload.skills = profile.skills.split(",").map(s => s.trim()).filter(Boolean);
      }
      const res = await fetch(apiUrl("/api/profile"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify(profile)
      });

      const data = await res.json();

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
        showToast("Profile setup complete!", "success");
        setTimeout(() => navigate("/dashboard"), 1000);
      } else {
        showToast(data.message || "Failed to save profile", "error");
      }
    } catch (error) {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  const currentQuestion = questions[currentStep - 1];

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
        <div className="upwork-card fade-in-up" style={{ maxWidth: "600px" }}>
          <div className="auth-brand">
            <img className="auth-logo" src={logo} alt="FreelanceFinder logo" />
          </div>
          <h2>Complete Your Profile</h2>
          <p style={{ color: "#6b7280", marginBottom: "2rem", textAlign: "center" }}>
            Welcome {user?.name}! Answer a few questions to get started.
          </p>

          <div style={{ marginBottom: "2rem" }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.5rem"
            }}>
              {questions.map((_, index) => (
                <div
                  key={index}
                  style={{
                    flex: 1,
                    height: "4px",
                    background: currentStep > index ? "#8B5CF6" : "#e5e7eb",
                    borderRadius: "2px",
                    marginRight: index < questions.length - 1 ? "0.5rem" : "0",
                    transition: "background 0.3s ease"
                  }}
                />
              ))}
            </div>
            <p style={{
              color: "#6b7280",
              fontSize: "0.875rem",
              textAlign: "center",
              marginTop: "0.5rem"
            }}>
              Question {currentStep} of {questions.length}
            </p>
          </div>

          <form onSubmit={currentStep === questions.length ? handleSubmit : (e) => { e.preventDefault(); handleNext(); }} className="upwork-form">
            <div className="form-group" style={{ marginBottom: "1rem" }}>
              <label>Profile Photo (optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files[0] || null)} />
            </div>
            <div className="form-group" style={{ minHeight: "150px" }}>
              <label>{currentQuestion.label}</label>
              {currentQuestion.type === "textarea" ? (
                <textarea
                  placeholder={currentQuestion.placeholder}
                  value={profile[currentQuestion.id]}
                  onChange={(e) => setProfile({ ...profile, [currentQuestion.id]: e.target.value })}
                  rows={5}
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    border: "1.5px solid #e5e7eb",
                    borderRadius: "6px",
                    fontSize: "1rem",
                    resize: "vertical"
                  }}
                />
              ) : (
                <input
                  type={currentQuestion.type}
                  placeholder={currentQuestion.placeholder}
                  value={profile[currentQuestion.id]}
                  onChange={(e) => setProfile({ ...profile, [currentQuestion.id]: e.target.value })}
                />
              )}
            </div>

            <div style={{
              display: "flex",
              gap: "1rem",
              marginTop: "1.5rem"
            }}>
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="upwork-btn upwork-btn-secondary"
                  style={{ flex: 1 }}
                >
                  Previous
                </button>
              )}
              
              {currentStep < questions.length ? (
                <button
                  type="submit"
                  className="upwork-btn upwork-btn-primary"
                  style={{ flex: 1 }}
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  className="upwork-btn upwork-btn-primary"
                  style={{ flex: 1 }}
                  disabled={loading}
                >
                  {loading ? <ButtonLoader /> : "Complete Profile"}
                </button>
              )}
            </div>

            <div style={{ marginTop: "1rem", textAlign: "center" }}>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6b7280",
                  textDecoration: "underline",
                  cursor: "pointer",
                  fontSize: "0.875rem"
                }}
              >
                Skip for now
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default ProfileSetup;
