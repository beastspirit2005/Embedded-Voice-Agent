import mongoose from "mongoose";
import dns from "node:dns";

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

const ConnectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL environment variable is not set");
  }

  if (!globalThis.__mongooseConnPromise) {
    globalThis.__mongooseConnPromise = mongoose
      .connect(process.env.MONGODB_URL, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((m) => {
        console.log("Connected to MongoDB");
        return m.connection;
      })
      .catch((error) => {
        globalThis.__mongooseConnPromise = null;
        console.error("Error connecting to MongoDB", error);
        throw error;
      });
  }

  return globalThis.__mongooseConnPromise;
};

export default ConnectDB;
