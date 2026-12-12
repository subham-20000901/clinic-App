import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

// We only send back safe user details (never the password)
const formatUser = (user) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};

// POST /api/auth/register
// Creates a new PATIENT account.
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Basic validation
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // 2. Check if this email is already registered
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    // 3. Create the user.
    // IMPORTANT: we do NOT read "role" from req.body.
    // Anyone registering here is always a patient, so nobody can make
    // themselves staff by sending role: "staff".
    // The password is hashed automatically by the pre("save") step in User.js
    const user = await User.create({ name, email, password, role: "patient" });

    // 4. Send back a token so the user is logged in right away
    res.status(201).json({
      message: "Registration successful",
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    // Error code 11000 = duplicate key. It can happen if two requests with the
    // same email arrive at the same moment.
    if (error.code === 11000) {
      return res.status(400).json({ message: "Email is already registered" });
    }
    console.error("Register error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

// POST /api/auth/login
// Works for both patients and staff.
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // The password field is hidden by default, so we ask for it with .select("+password")
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    // Same message for "no such user" and "wrong password".
    // This way an attacker cannot find out which emails exist.
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      message: "Login successful",
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

// GET /api/auth/me
// Returns the currently logged-in user (protectRoute puts them in req.user).
export const getCurrentUser = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};
