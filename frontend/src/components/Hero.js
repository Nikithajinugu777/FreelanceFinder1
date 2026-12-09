import { useNavigate } from "react-router-dom";

function Hero() {
  const navigate = useNavigate();
  const stats = [
    { value: "1000+", label: "Active projects" },
    { value: "50K+", label: "Freelancers" },
    { value: "4.9/5", label: "Client rating" }
  ];

  return (
    <>
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <span className="orb orb-1" />
          <span className="orb orb-2" />
          <span className="orb orb-3" />
        </div>

        <div className="hero-content fade-in">
          <span className="hero-eyebrow">FreelanceFinder</span>
          <h1>Hire elite freelancers and launch projects faster</h1>
          <p>
            A modern marketplace for hiring and delivery. Post a project in minutes,
            match with verified talent, and manage everything from one secure dashboard.
          </p>

          <div className="hero-actions">
            <button onClick={() => navigate("/register")} className="hero-btn">
              Get started
            </button>
            <button onClick={() => navigate("/dashboard")} className="hero-btn hero-secondary">
              View projects
            </button>
          </div>

          <div className="hero-search">
            <input
              type="text"
              placeholder="Search projects, skills, or roles"
              aria-label="Search"
            />
            <button type="button">Search</button>
          </div>

          <div className="hero-stats">
            {stats.map((stat) => (
              <div className="stat" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="hero-logos">
            <span>Trusted by teams at</span>
            <div className="logo-row">
              <span>NovaLabs</span>
              <span>Brightly</span>
              <span>Cloudnine</span>
              <span>Studio88</span>
            </div>
          </div>
        </div>

        <div className="hero-visual fade-in">
          <div className="hero-figure" aria-hidden="true">
            <img
              src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png"
              alt="Professional talent"
            />
          </div>
          <div className="hero-panel">
            <div className="panel-header">
              <span className="panel-dot"></span>
              <span className="panel-dot"></span>
              <span className="panel-dot"></span>
            </div>
            <div className="panel-body">
              <div className="panel-card">
                <div className="panel-title">Senior Product Designer</div>
                <div className="panel-sub">Remote, 6 weeks</div>
                <div className="panel-tag">Top match</div>
              </div>
              <div className="panel-card">
                <div className="panel-title">Full Stack Engineer</div>
                <div className="panel-sub">Remote, 3 months</div>
                <div className="panel-tag">Verified</div>
              </div>
            </div>
          </div>
          <div className="hero-card hero-card-top">
            <div className="hero-card-title">Verified talent</div>
            <div className="hero-card-sub">Screened and ready</div>
          </div>
          <div className="hero-card hero-card-bottom">
            <div className="hero-card-title">Fast hiring</div>
            <div className="hero-card-sub">Avg. 48h to start</div>
          </div>
        </div>
      </section>

      <section className="hero-band">
        <div className="hero-band-inner">
          <div className="band-content">
            <p className="band-kicker">Join our growing community</p>
            <h3>Trusted by 30,000+ happy customers worldwide</h3>
            <div className="band-logos">
              <span>NovaLabs</span>
              <span>Brightly</span>
              <span>Cloudnine</span>
              <span>Studio88</span>
            </div>
          </div>
        </div>
      </section>

      <div className="features-section">
        <h2 className="section-title fade-in-up">Why Choose FreelanceFinder?</h2>
        <div className="features-grid">
          <div className="feature-card fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div className="feature-icon">🎯</div>
            <h3>Find Perfect Projects</h3>
            <p>Browse through thousands of projects matching your skills and expertise</p>
          </div>
          <div className="feature-card fade-in-up" style={{ animationDelay: '0.2s' }}>
            <div className="feature-icon">💼</div>
            <h3>Build Your Portfolio</h3>
            <p>Showcase your work and grow your professional reputation</p>
          </div>
          <div className="feature-card fade-in-up" style={{ animationDelay: '0.3s' }}>
            <div className="feature-icon">💰</div>
            <h3>Secure Payments</h3>
            <p>Get paid on time with our secure payment system</p>
          </div>
          <div className="feature-card fade-in-up" style={{ animationDelay: '0.4s' }}>
            <div className="feature-icon">🚀</div>
            <h3>Grow Your Career</h3>
            <p>Connect with clients worldwide and expand your opportunities</p>
          </div>
        </div>
      </div>
    </>
  );
}

export default Hero;
