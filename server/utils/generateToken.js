import jwt from "jsonwebtoken";

// Creates a login token (JWT) for a user.
// The token contains the user's id and is signed with our secret key.
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d", // after 7 days the user must log in again
  });
};

export default generateToken;
