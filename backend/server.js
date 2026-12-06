const mongoose = require("mongoose");

const app = require("./app");

const PORT = process.env.PORT || 3000;

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("MONGODB_URI is missing");

  process.exit(1);
}

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI);

    console.log("MongoDB connected successfully");

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(
        `Backend running on port ${PORT} in ${process.env.NODE_ENV} mode`,
      );
    });

    // Graceful shutdown
    process.on("SIGTERM", async () => {
      console.log("SIGTERM received");

      server.close(async () => {
        await mongoose.disconnect();

        process.exit(0);
      });
    });

    process.on("SIGINT", async () => {
      server.close(async () => {
        await mongoose.disconnect();

        process.exit(0);
      });
    });
  } catch (error) {
    console.error("Application startup failed:", error);

    process.exit(1);
  }
}

startServer();
