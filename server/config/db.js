import mongoose from "mongoose";

// This function connects our app to MongoDB.
// We call it once, when the server starts.
const connectDB = async () => {
  try {
    // MONGO_URI comes from the .env file
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    // Without a database the app is useless, so we stop the server.
    process.exit(1);
  }
};

export default connectDB;
