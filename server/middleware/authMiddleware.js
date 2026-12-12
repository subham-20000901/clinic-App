import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Middleware that checks: "Is this person logged in?"
// The frontend sends the token in a header like:
//   Authorization: Bearer <token>
export const protectRoute = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Is there a token at all?
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in. Token missing." });
    }
    const token = authHeader.split(" ")[1];

    // 2. Is the token real and not expired?
    // jwt.verify throws an error if the token is fake, changed, or expired.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find the user the token belongs to
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // 4. Attach the user to the request so later code can use req.user
    req.user = user;

    // 5. Let the request continue to the next step
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Invalid or expired token. Please log in again." });
  }
};
