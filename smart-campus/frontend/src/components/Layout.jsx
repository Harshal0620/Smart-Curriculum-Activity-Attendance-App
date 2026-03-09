import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const navConfig = {
  teacher: [
    { to: "/teacher/dashboard", label: "Dashboard" },
    { to: "/teacher/courses", label: "My Courses" },
    { to: "/teacher/attendance", label: "Attendance" },
    { to: "/teacher/activities", label: "Activities" },
    { to: "/teacher/reports", label: "Reports" }
  ],
  student: [
    { to: "/student/dashboard", label: "Dashboard" },
    { to: "/student/courses", label: "My Courses" },
    { to: "/student/attendance", label: "Attendance" },
    { to: "/student/activities", label: "Activities" },
    { to: "/student/reports", label: "Reports" }
  ]
};

const Layout = ({ title, children }) => {
  const { user, logout } = useAuth();
  const links = navConfig[user?.role] || [];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <h1 className="brand">Smart Campus</h1>
          <p className="brand-subtitle">{user?.role === "teacher" ? "Teacher Panel" : "Student Panel"}</p>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <button className="btn btn-secondary" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <h2>{title}</h2>
          <div className="topbar-user">
            <span>{user?.fullName}</span>
            <small>{user?.email}</small>
          </div>
        </header>

        <section className="page-content">{children}</section>
      </main>
    </div>
  );
};

export default Layout;
