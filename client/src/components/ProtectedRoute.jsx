import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/helpers";

// Guards a group of pages.
// allowedRole can be a string or an array of roles.
//  - Not logged in           -> go to the login page
//  - Logged in, wrong role   -> go to their own dashboard
//  - Logged in, correct role -> show the page (<Outlet /> = the child route)
const ProtectedRoute = ({ allowedRole }) => {
  const { user } = useAuth();
  const allowedRoles = Array.isArray(allowedRole) ? allowedRole : [allowedRole];

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }
  return <Outlet />;
};

export default ProtectedRoute;
