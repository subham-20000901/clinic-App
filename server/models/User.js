import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// A Schema describes the shape of one document (one "row") in the users collection.
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true, // removes extra spaces at the start/end
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true, // MongoDB will not allow two users with the same email
    lowercase: true, // "Rahul@Gmail.com" is saved as "rahul@gmail.com"
    trim: true,
    match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters"],
    select: false, // by default, queries will NOT return the password
  },
  role: {
    type: String,
    enum: ["patient", "staff", "admin"], // admin is created by seed/admin tools, not public registration
    default: "patient",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// This runs automatically BEFORE every save().
// It turns the plain password into a scrambled (hashed) one.
userSchema.pre("save", async function () {
  // If the password was not changed, do nothing
  if (!this.isModified("password")) return;

  // "salt" = random extra text mixed in, so two equal passwords get different hashes
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// A helper method we can call on any user: user.matchPassword("typedPassword")
// bcrypt hashes the typed password the same way and compares the two.
userSchema.methods.matchPassword = async function (typedPassword) {
  return await bcrypt.compare(typedPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
