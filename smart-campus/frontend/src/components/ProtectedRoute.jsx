import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const roleHome = {
  teacher: "/teacher/dashboard",
  student: "/student/dashboard"
};

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { loading, user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="centered-screen">
        <p>Loading Smart Campus...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleHome[user.role]} replace />;
  }

  return children;
};

export default ProtectedRoute;
