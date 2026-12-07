const dns = require("dns");
const mongoose = require("mongoose");

// Connect to MongoDB using the connection string stored in .env
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error("Missing MONGO_URI in environment variables.");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // On some Windows setups Node's c-ares DNS fails SRV lookups with ECONNREFUSED;
    // retry once with public DNS resolvers when using mongodb+srv://
    if (error.message && error.message.includes("querySrv ECONNREFUSED")) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        const conn = await mongoose.connect(mongoUri);
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return;
      } catch (retryError) {
        console.error("MongoDB connection failed:", retryError.message);
        process.exit(1);
      }
    }

    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
