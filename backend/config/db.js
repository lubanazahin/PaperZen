import dns from "node:dns";
import mongoose from "mongoose";

try {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {
  console.warn("Could not set custom DNS servers:", e.message);
}

let connectPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectPromise) {
    return connectPromise;
  }

  if (!process.env.MONGODB_URI) {
    try {
      process.loadEnvFile();
    } catch {
      console.debug("No .env file found; using injected environment variables.");
    }
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not set in environment variables or .env file");
  }

  connectPromise = mongoose
    .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
    .then((conn) => {
      console.log(`MongoDB Connected Successfully: ${conn.connection.host}`);
      return conn;
    })
    .catch((error) => {
      connectPromise = null;
      console.error(`MongoDB Connection Error: ${error.message}`);
      throw error;
    });

  return connectPromise;
};

export default connectDB;
