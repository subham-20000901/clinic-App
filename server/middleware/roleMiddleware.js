// Middleware that checks: "Is this person ALLOWED to do this?"
// It must run AFTER protectRoute, because it needs req.user.
//
// Usage in a route:
//   router.get("/appointments", protectRoute, allowRoles("staff"), handler)
export const allowRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "You do not have permission to do this" });
    }
    next();
  };
};
