import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Loading from "../components/Loading";
import Toast from "../components/Toast";
import Modal from "../components/Modal";
import { ButtonLoader } from "../components/Loading";
import { apiUrl, assetUrl } from "../config/api";

function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectBids, setProjectBids] = useState([]);
  const [loadingBids, setLoadingBids] = useState(false);
  const [freelancerBids, setFreelancerBids] = useState({});
  const [applyProject, setApplyProject] = useState(null);
  const [applicationForm, setApplicationForm] = useState({
    coverLetter: "",
    expectedBudget: "",
    availability: "",
    resume: null
  });
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  
  // Create project form
  const [newProject, setNewProject] = useState({
    title: "",
    description: "",
    budget: ""
  });

  // Filtering logic
  const getFilteredProjects = () => {
    let filtered = projects;

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (selectedFilter !== "all") {
      filtered = filtered.filter(p => p.status === selectedFilter);
    }

    // Budget filter
    if (minBudget) {
      filtered = filtered.filter(p => p.budget >= Number(minBudget));
    }
    if (maxBudget) {
      filtered = filtered.filter(p => p.budget <= Number(maxBudget));
    }

    return filtered;
  };

  // Pagination logic
  const filteredProjects = getFilteredProjects();
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedFilter("all");
    setMinBudget("");
    setMaxBudget("");
    setCurrentPage(1);
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl("/api/projects"), {
        headers: {
          "Authorization": token
        }
      });
      const data = await res.json();
      const allProjects = Array.isArray(data) ? data : [];
      const filteredProjects = user?.role === "client"
        ? allProjects.filter((project) => {
            const clientId = project?.clientId?._id || project?.clientId;
            return clientId === user?.id;
          })
        : allProjects;
      setProjects(filteredProjects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      showToast("Failed to load projects", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, navigate]);

  useEffect(() => {
    if (user?.role === "freelancer" && user?.id) {
      fetchFreelancerBids();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, user?.id]);

  useEffect(() => {
    if (selectedProject && user?.role === "client") {
      fetchProjectBids(selectedProject._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProject]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfileMenu && !event.target.closest('button')) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showProfileMenu]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  const fetchProjectBids = async (projectId) => {
    try {
      setLoadingBids(true);
      const res = await fetch(apiUrl(`/api/bids/project/${projectId}`));
      const data = await res.json();
      setProjectBids(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching bids:", error);
      showToast("Failed to load applications", "error");
    } finally {
      setLoadingBids(false);
    }
  };

  const fetchFreelancerBids = async () => {
    try {
      const res = await fetch(apiUrl(`/api/bids/freelancer/${user?.id}`));
      const data = await res.json();
      if (Array.isArray(data)) {
        const map = data.reduce((acc, bid) => {
          acc[bid.projectId?._id || bid.projectId] = bid;
          return acc;
        }, {});
        setFreelancerBids(map);
      }
    } catch (error) {
      console.error("Error fetching freelancer bids:", error);
    }
  };

  const acceptOffer = async (bid) => {
    if (!window.confirm("Accept this offer and move payment to escrow?")) return;
    try {
      setSubmitting(true);
      const res = await fetch(apiUrl("/api/bids/freelancer/accept"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": localStorage.getItem("token")
        },
        body: JSON.stringify({ bidId: bid._id, projectId: bid.projectId?._id || bid.projectId })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || "Offer accepted — escrow active", "success");
        fetchProjects();
        fetchFreelancerBids();
      } else {
        showToast(data.message || "Failed to accept offer", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const submitApplication = async (e) => {
    e.preventDefault();

    if (!applyProject?._id) {
      showToast("Select a project to apply", "error");
      return;
    }

    if (!applicationForm.coverLetter || !applicationForm.expectedBudget || !applicationForm.availability || !applicationForm.resume) {
      showToast("Please fill all application fields", "error");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("projectId", applyProject._id);
      formData.append("freelancerId", user?.id);
      formData.append("coverLetter", applicationForm.coverLetter);
      formData.append("expectedBudget", applicationForm.expectedBudget);
      formData.append("availability", applicationForm.availability);
      formData.append("resume", applicationForm.resume);

      const res = await fetch(apiUrl("/api/bids/apply"), {
        method: "POST",
        body: formData
      });
      const data = await res.json();

      if (res.ok || data.message === "Applied successfully") {
        showToast("Application submitted successfully! 🎉", "success");
        setIsApplyModalOpen(false);
        setApplyProject(null);
        setApplicationForm({
          coverLetter: "",
          expectedBudget: "",
          availability: "",
          resume: null
        });
        fetchFreelancerBids();
      } else {
        showToast(data.message || "Failed to apply", "error");
      }
    } catch (error) {
      console.error("Error applying:", error);
      showToast("Failed to apply for project", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const updateBidStatus = async (action, bidId, projectId) => {
    try {
      setSubmitting(true);
      const res = await fetch(apiUrl(`/api/bids/${action}`), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": localStorage.getItem("token") },
        body: JSON.stringify({ bidId, projectId })
      });
      const data = await res.json();

      if (res.ok) {
        showToast(data.message || "Status updated", "success");
        fetchProjectBids(projectId);
        fetchProjects();
      } else {
        showToast(data.message || "Failed to update status", "error");
      }
    } catch (error) {
      console.error("Error updating bid:", error);
      showToast("Failed to update status", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const createProject = async (e) => {
    e.preventDefault();
    
    if (!newProject.title || !newProject.description || !newProject.budget) {
      showToast("Please fill all fields", "error");
      return;
    }

    if (!user?.id) {
      showToast("Please log in again to create a project", "error");
      return;
    }

    if (!/^[a-f\d]{24}$/i.test(user.id)) {
      showToast("Invalid user session. Please log in again.", "error");
      return;
    }

    const projectData = {
      title: newProject.title,
      description: newProject.description,
      budget: Number(newProject.budget),
      clientId: user.id
    };

    console.log("Creating project with data:", projectData);

    try {
      setSubmitting(true);
      const res = await fetch(apiUrl("/api/add-project"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify(projectData)
      });
      
      const data = await res.json();
      console.log("Server response:", data);
      
      if (res.ok || data.message === "Project added successfully") {
        showToast("Project created successfully! 🚀", "success");
        setIsModalOpen(false);
        setNewProject({ title: "", description: "", budget: "" });
        fetchProjects();
      } else {
        showToast(data.message || "Failed to create project", "error");
      }
    } catch (error) {
      console.error("Error creating project:", error);
      showToast(`Failed to create project: ${error.message}`, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    showToast("Logged out successfully", "success");
    setTimeout(() => navigate("/login"), 1000);
  };

  const deleteProject = async (projectId, e) => {
    if (e) e.stopPropagation();
    
    if (!window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(apiUrl(`/api/projects/${projectId}`), {
        method: "DELETE",
        headers: {
          "Authorization": token
        }
      });
      
      const data = await res.json();
      
      if (res.ok) {
        showToast("Project deleted successfully", "success");
        fetchProjects();
        if (selectedProject?._id === projectId) {
          setSelectedProject(null);
        }
      } else {
        showToast(data.message || "Failed to delete project", "error");
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      showToast("Failed to delete project", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container fade-in">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="dashboard-header">
        <div>
          <h2>Welcome back, {user?.name}! 🎉</h2>
          <span className="user-role">
            {user?.role === "client" ? "🏢 Client" : "💼 Freelancer"}
          </span>
        </div>
        
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {user?.role === "client" && (
            <button 
              className="btn" 
              style={{ width: "auto", marginTop: 0 }}
              onClick={() => setIsModalOpen(true)}
            >
              + Create Project
            </button>
          )}
          
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              style={{
                background: "#8B5CF6",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "45px",
                height: "45px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontSize: "1.2rem",
                fontWeight: "600",
                boxShadow: "0 2px 8px rgba(139, 92, 246, 0.3)"
              }}
            >
              {user?.avatar ? (
                <img src={assetUrl(user.avatar)} alt="avatar" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
              ) : (
                user?.name?.charAt(0).toUpperCase()
              )}
            </button>
            
            {showProfileMenu && (
              <div
                style={{
                  position: "absolute",
                  top: "55px",
                  right: "0",
                  background: "white",
                  borderRadius: "12px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                  padding: "1.5rem",
                  minWidth: "300px",
                  zIndex: 1000,
                  border: "1px solid #e5e7eb"
                }}
              >
                <div style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "1rem", marginBottom: "1rem" }}>
                  <h3 style={{ margin: "0 0 0.5rem 0", color: "#1f2937" }}>{user?.name}</h3>
                  <p style={{ margin: "0", color: "#6b7280", fontSize: "0.875rem" }}>{user?.role}</p>
                </div>
                
                {user?.profileComplete && (
                  <div style={{ marginBottom: "1rem" }}>
                    {user?.yearsOfExperience && (
                      <div style={{ marginBottom: "0.5rem" }}>
                        <strong style={{ color: "#374151", fontSize: "0.875rem" }}>Experience:</strong>{" "}
                        <span style={{ color: "#6b7280", fontSize: "0.875rem" }}>{user.yearsOfExperience}</span>
                      </div>
                    )}
                    {user?.skills && (
                      <div style={{ marginBottom: "0.5rem" }}>
                        <strong style={{ color: "#374151", fontSize: "0.875rem" }}>Skills:</strong>{" "}
                        <span style={{ color: "#6b7280", fontSize: "0.875rem" }}>{user.skills}</span>
                      </div>
                    )}
                    {user?.location && (
                      <div style={{ marginBottom: "0.5rem" }}>
                        <strong style={{ color: "#374151", fontSize: "0.875rem" }}>Location:</strong>{" "}
                        <span style={{ color: "#6b7280", fontSize: "0.875rem" }}>{user.location}</span>
                      </div>
                    )}
                    {user?.availability && (
                      <div style={{ marginBottom: "0.5rem" }}>
                        <strong style={{ color: "#374151", fontSize: "0.875rem" }}>Availability:</strong>{" "}
                        <span style={{ color: "#6b7280", fontSize: "0.875rem" }}>{user.availability}</span>
                      </div>
                    )}
                    {user?.bio && (
                      <div style={{ marginBottom: "0.5rem" }}>
                        <strong style={{ color: "#374151", fontSize: "0.875rem" }}>Bio:</strong>{" "}
                        <p style={{ color: "#6b7280", fontSize: "0.875rem", margin: "0.25rem 0 0 0" }}>{user.bio}</p>
                      </div>
                    )}
                  </div>
                )}
                
                {!user?.profileComplete && (
                  <div style={{ 
                    background: "#fef3c7", 
                    padding: "0.75rem", 
                    borderRadius: "8px",
                    marginBottom: "1rem",
                    border: "1px solid #fde68a"
                  }}>
                    <p style={{ margin: 0, fontSize: "0.875rem", color: "#92400e" }}>
                      Complete your profile to stand out!
                    </p>
                    <button
                      onClick={() => navigate("/profile-setup")}
                      style={{
                        background: "#8B5CF6",
                        color: "white",
                        border: "none",
                        padding: "0.5rem 1rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "0.875rem",
                        marginTop: "0.5rem",
                        width: "100%"
                      }}
                    >
                      Complete Profile
                    </button>
                  </div>
                )}
                
                <button
                  onClick={handleLogout}
                  style={{
                    background: "#ef4444",
                    color: "white",
                    border: "none",
                    padding: "0.75rem 1.5rem",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "0.95rem",
                    width: "100%",
                    fontWeight: "500",
                    transition: "background 0.2s"
                  }}
                  onMouseOver={(e) => e.target.style.background = "#dc2626"}
                  onMouseOut={(e) => e.target.style.background = "#ef4444"}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h3 className="section-title" style={{ marginBottom: 0 }}>
          {user?.role === "client" ? "Your Projects" : "Available Projects"}
        </h3>
        <button 
          onClick={fetchProjects} 
          className="btn-secondary"
          style={{ padding: "0.6rem 1.5rem", width: "auto", marginTop: 0 }}
        >
          🔄 Refresh
        </button>
      </div>

      {/* Search and Filter Controls */}
      {user?.role === "freelancer" && (
        <div className="dashboard-controls">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search projects by title or description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          
          <div className="filter-group">
            <button
              className={`filter-btn ${selectedFilter === "all" ? "active" : ""}`}
              onClick={() => {
                setSelectedFilter("all");
                setCurrentPage(1);
              }}
            >
              All
            </button>
            <button
              className={`filter-btn ${selectedFilter === "open" ? "active" : ""}`}
              onClick={() => {
                setSelectedFilter("open");
                setCurrentPage(1);
              }}
            >
              Open
            </button>
            <button
              className={`filter-btn ${selectedFilter === "closed" ? "active" : ""}`}
              onClick={() => {
                setSelectedFilter("closed");
                setCurrentPage(1);
              }}
            >
              Closed
            </button>
          </div>

          {(searchQuery || selectedFilter !== "all" || minBudget || maxBudget) && (
            <button
              className="btn btn-secondary"
              onClick={resetFilters}
              style={{ padding: "0.6rem 1.2rem", width: "auto", marginTop: 0 }}
            >
              ✕ Clear Filters
            </button>
          )}
        </div>
      )}

      {loading ? (
        <Loading text="Loading projects..." />
      ) : (
        <div className="cards-grid fade-in-up">
          {projects.length === 0 ? (
            <div style={{ 
              gridColumn: "1/-1", 
              textAlign: "center", 
              padding: "4rem",
              background: "white",
              borderRadius: "20px"
            }}>
              <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>📋</div>
              <h3 style={{ color: "var(--dark-text)", marginBottom: "0.5rem" }}>
                No projects yet
              </h3>
              <p style={{ color: "var(--light-text)" }}>
                {user?.role === "client" 
                  ? "Create your first project to get started!" 
                  : "Check back later for new opportunities!"}
              </p>
            </div>
          ) : (
            projects.map((p, index) => (
              (() => {
                const myBid = freelancerBids[p._id];
                return (
              <div 
                className="project-card" 
                key={p._id}
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => setSelectedProject(p)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <div>
                    <span className="status-badge">{p.status}</span>
                    {user?.role === "freelancer" && myBid && (
                      <span className="status-badge" style={{ marginLeft: "0.5rem" }}>
                        Applied: {myBid.status}
                      </span>
                    )}
                  </div>
                  {user?.role === "client" && (
                    <button
                      onClick={(e) => deleteProject(p._id, e)}
                      disabled={submitting}
                      style={{
                        background: "#fee2e2",
                        color: "#dc2626",
                        border: "none",
                        borderRadius: "8px",
                        padding: "0.4rem 0.75rem",
                        cursor: "pointer",
                        fontSize: "0.85rem",
                        fontWeight: "600",
                        transition: "all 0.2s",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.25rem"
                      }}
                      onMouseOver={(e) => {e.target.style.background = "#fecaca"; e.target.style.transform = "scale(1.05)"}}
                      onMouseOut={(e) => {e.target.style.background = "#fee2e2"; e.target.style.transform = "scale(1)"}}
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
                <h3>{p.title}</h3>
                <p>{p.description?.substring(0, 100)}{p.description?.length > 100 ? "..." : ""}</p>
                <div className="budget">₹{p.budget?.toLocaleString()}</div>
                <p style={{ fontSize: "0.9rem", color: "var(--light-text)" }}>
                  <strong>Client:</strong> {p.clientId?.name || "N/A"}
                </p>

                {user?.role === "freelancer" && p.status === "open" && !myBid && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setApplyProject(p);
                      setIsApplyModalOpen(true);
                    }}
                    disabled={submitting}
                  >
                    {submitting ? <ButtonLoader /> : "Apply Now ✨"}
                  </button>
                )}
              </div>
                );
              })()
            ))
          )}
        </div>
      )}

      {/* Freelancer applications list */}
      {user?.role === "freelancer" && (
        <div style={{ marginTop: "2rem" }}>
          <h3 className="section-title">Your Applications</h3>
          <div className="cards-grid">
            {Object.values(freelancerBids).length === 0 ? (
              <div style={{ padding: "1.5rem", background: "white", borderRadius: "12px" }}>No applications yet</div>
            ) : (
              Object.values(freelancerBids).map((b) => (
                <div key={b._id} className="project-card">
                  <h4 style={{ margin: 0 }}>{b.projectId?.title || 'Project'}</h4>
                  <p style={{ margin: '0.5rem 0' }}>{b.coverLetter?.substring(0, 120)}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--light-text)' }}>Status: {b.status} {b.paymentStatus ? `| payment: ${b.paymentStatus}` : ''}</p>
                  {b.status === 'client_accepted' && (
                    <button onClick={() => acceptOffer(b)} disabled={submitting}>
                      {submitting ? <ButtonLoader /> : 'Accept Offer & Escrow'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="✨ Create New Project"
      >
        <form onSubmit={createProject} style={{ marginTop: "0.5rem" }}>
          <div className="modal-form-group">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "1.1rem" }}>📝</span> Project Title *
            </label>
            <input
              type="text"
              placeholder="e.g., Build a React Website"
              value={newProject.title}
              onChange={(e) => setNewProject({...newProject, title: e.target.value})}
              required
              style={{ fontSize: "0.95rem" }}
            />
            <p style={{ 
              fontSize: "0.8rem", 
              color: "#6b7280", 
              marginTop: "0.5rem", 
              marginBottom: 0,
              paddingLeft: "0.25rem"
            }}>
              Give your project a clear, descriptive title
            </p>
          </div>

          <div className="modal-form-group">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "1.1rem" }}>📋</span> Description *
            </label>
            <textarea
              placeholder="Describe your project requirements, deliverables, and timeline..."
              value={newProject.description}
              onChange={(e) => setNewProject({...newProject, description: e.target.value})}
              required
              style={{ 
                minHeight: "120px",
                fontSize: "0.95rem",
                lineHeight: "1.6"
              }}
            />
            <p style={{ 
              fontSize: "0.8rem", 
              color: "#6b7280", 
              marginTop: "0.5rem", 
              marginBottom: 0,
              paddingLeft: "0.25rem"
            }}>
              Be specific about what you need to attract the right freelancers
            </p>
          </div>

          <div className="modal-form-group">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "1.1rem" }}>💰</span> Budget (₹) *
            </label>
            <input
              type="number"
              placeholder="e.g., 50000"
              value={newProject.budget}
              onChange={(e) => setNewProject({...newProject, budget: e.target.value})}
              required
              min="0"
              style={{ fontSize: "0.95rem" }}
            />
            <p style={{ 
              fontSize: "0.8rem", 
              color: "#6b7280", 
              marginTop: "0.5rem", 
              marginBottom: 0,
              paddingLeft: "0.25rem"
            }}>
              Set a realistic budget based on project scope
            </p>
          </div>

          <div className="modal-actions">
            <button 
              type="button" 
              className="modal-btn-secondary"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="modal-btn-primary"
              disabled={submitting}
            >
              {submitting ? <ButtonLoader /> : "Create Project 🚀"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Project Details Modal */}
      <Modal
        isOpen={selectedProject !== null}
        onClose={() => setSelectedProject(null)}
        title="Project Details"
      >
        {selectedProject && (
          <div>
            <div style={{ marginBottom: "1.5rem" }}>
              <span className="status-badge">{selectedProject.status}</span>
            </div>
            <h3 style={{ marginBottom: "1rem", color: "var(--dark-text)" }}>
              {selectedProject.title}
            </h3>
            <p style={{ color: "var(--light-text)", lineHeight: "1.6", marginBottom: "1.5rem" }}>
              {selectedProject.description}
            </p>
            
            <div style={{ 
              background: "var(--light-purple)", 
              padding: "1.5rem", 
              borderRadius: "15px",
              marginBottom: "1.5rem"
            }}>
              <div style={{ marginBottom: "0.8rem" }}>
                <strong>Budget:</strong>
                <div className="budget" style={{ marginTop: "0.5rem" }}>
                  ₹{selectedProject.budget?.toLocaleString()}
                </div>
              </div>
              <div>
                <strong>Client:</strong> {selectedProject.clientId?.name || "N/A"}
              </div>
            </div>

            {user?.role === "client" && (
              <div style={{ marginBottom: "1.5rem" }}>
                <h4 style={{ marginBottom: "0.75rem", color: "var(--dark-text)" }}>
                  Applications
                </h4>
                {loadingBids ? (
                  <p style={{ color: "var(--light-text)" }}>Loading applications...</p>
                ) : projectBids.length === 0 ? (
                  <p style={{ color: "var(--light-text)" }}>No applications yet.</p>
                ) : (
                  projectBids.map((bid) => (
                    <div
                      key={bid._id}
                      style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: "12px",
                        padding: "1rem",
                        marginBottom: "0.75rem",
                        background: "#ffffff"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ fontWeight: 600 }}>{bid.freelancerId?.name || "Freelancer"}</div>
                        <span className="status-badge">{bid.status}</span>
                      </div>
                      <div style={{ fontSize: "0.9rem", color: "var(--light-text)" }}>
                        {bid.freelancerId?.email}
                      </div>
                      <div style={{ marginTop: "0.6rem", fontSize: "0.95rem" }}>
                        <strong>Expected Budget:</strong> ₹{Number(bid.expectedBudget || 0).toLocaleString()}
                      </div>
                      <div style={{ marginTop: "0.4rem", fontSize: "0.95rem" }}>
                        <strong>Availability:</strong> {bid.availability}
                      </div>
                      <div style={{ marginTop: "0.6rem", color: "var(--light-text)" }}>
                        {bid.coverLetter}
                      </div>
                      <div style={{ marginTop: "0.6rem" }}>
                        <a
                          href={assetUrl(bid.resumeUrl)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "#2563eb", fontWeight: 600, textDecoration: "none" }}
                        >
                          View Resume
                        </a>
                      </div>
                      <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.8rem" }}>
                        <button
                          className="btn"
                          style={{ width: "auto" }}
                          disabled={submitting || (bid.status !== "pending" && bid.status !== "shortlisted")}
                          onClick={() => updateBidStatus("accept", bid._id, selectedProject._id)}
                        >
                          Accept
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ width: "auto" }}
                          disabled={submitting || (bid.status !== "pending" && bid.status !== "shortlisted")}
                          onClick={() => updateBidStatus("reject", bid._id, selectedProject._id)}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {user?.role === "freelancer" && selectedProject.status === "open" && !freelancerBids[selectedProject._id] && (
              <button 
                className="btn"
                onClick={() => {
                  setApplyProject(selectedProject);
                  setIsApplyModalOpen(true);
                  setSelectedProject(null);
                }}
                disabled={submitting}
              >
                {submitting ? <ButtonLoader /> : "Apply for this Project ✨"}
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Apply to Project Modal */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => {
          setIsApplyModalOpen(false);
          setApplyProject(null);
        }}
        title="Apply to Project"
      >
        <form onSubmit={submitApplication}>
          <div className="modal-form-group">
            <label>Cover Letter *</label>
            <textarea
              placeholder="Tell the client why you're a great fit"
              value={applicationForm.coverLetter}
              onChange={(e) => setApplicationForm({ ...applicationForm, coverLetter: e.target.value })}
              required
            />
          </div>

          <div className="modal-form-group">
            <label>Expected Budget (₹) *</label>
            <input
              type="number"
              placeholder="e.g., 25000"
              value={applicationForm.expectedBudget}
              onChange={(e) => setApplicationForm({ ...applicationForm, expectedBudget: e.target.value })}
              required
              min="0"
            />
          </div>

          <div className="modal-form-group">
            <label>Availability *</label>
            <input
              type="text"
              placeholder="e.g., 20 hrs/week"
              value={applicationForm.availability}
              onChange={(e) => setApplicationForm({ ...applicationForm, availability: e.target.value })}
              required
            />
          </div>

          <div className="modal-form-group">
            <label>Resume (PDF/DOC/DOCX) *</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setApplicationForm({ ...applicationForm, resume: e.target.files[0] })}
              required
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-secondary"
              onClick={() => {
                setIsApplyModalOpen(false);
                setApplyProject(null);
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-btn-primary"
              disabled={submitting}
            >
              {submitting ? <ButtonLoader /> : "Submit Application"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Dashboard;
