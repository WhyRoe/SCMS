import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";

function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const showAuthLinks = !isAuthenticated && location.pathname !== "/login";

  return (
    <header className="shell top-nav">
      <div className="brand">
        <span className="brand-mark">SCMS</span>
        <div className="brand-text">
          <span className="brand-title">Student Complaint</span>
          <span className="brand-sub">Flow Console</span>
        </div>
      </div>

      <nav className="nav-links">
        {isAuthenticated ? (
          <>
            <Link to="/">Dashboard</Link>
            {user?.role && ["deptOfficer", "collegeOfficer", "sscOfficer"].includes(user.role) && (
              <Link to="/officer">Officer</Link>
            )}
            {user?.role === "admin" && <Link to="/admin">Admin</Link>}
            <button className="ghost" onClick={handleLogout}>
              Logout
            </button>
            <div className="pill">{user?.role || "user"}</div>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            {showAuthLinks && <Link to="/register">Register</Link>}
          </>
        )}
      </nav>
    </header>
  );
}

export default NavBar;
