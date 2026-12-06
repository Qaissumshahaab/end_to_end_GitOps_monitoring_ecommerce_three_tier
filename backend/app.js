const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Load environment variables
dotenv.config();

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const cartRoutes = require("./routes/cart");
const orderRoutes = require("./routes/orders");

const app = express();

// Configure CORS. The frontend's vite.config.js runs the dev server on
// port 3000 (not Vite's own default of 5173), and `vite preview` defaults
// to 4173, so all three are allowed here alongside the true Vite default
// in case that config ever changes. CORS_ORIGIN in .env can add/override
// origins for a production deployment without touching this file.
const defaultDevOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];
const configuredOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins =
  configuredOrigins.length > 0 ? configuredOrigins : defaultDevOrigins;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

// Security headers
app.use(helmet());

// JSON request size restriction
app.use(
  express.json({
    limit: "1mb",
  }),
);

app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/", (req, res) => {
  res.json({ status: "success", message: "E-commerce API is running" });
});

// Mount routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// 404 Route Not Found handler
app.use((req, res, next) => {
  res.status(404).json({ message: `Not Found - ${req.originalUrl}` });
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  const statusCode =
    res.statusCode !== 200 ? res.statusCode : err.statusCode || 500;
  console.error("Error occurred:", err.message);

  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 100,

  standardHeaders: true,

  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// Liveness endpoint
app.get("/healthz", (req, res) => {
  res.status(200).json({
    status: "healthy",
  });
});

// Readiness endpoint
app.get("/readyz", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  if (!databaseConnected) {
    return res.status(503).json({
      status: "not ready",

      database: "disconnected",
    });
  }

  res.status(200).json({
    status: "ready",

    database: "connected",
  });
});

// Example API endpoint
app.get("/api/v1/status", (req, res) => {
  res.json({
    message: "Backend is running",

    status: "success",
  });
});

// MongoDB Connection and Server Start
// const PORT = process.env.PORT || 5000;
// const MONGODB_URI = process.env.MONGODB_URI;

// mongoose
//   .connect(MONGODB_URI)
//   .then(() => {
//     console.log(`Connected to MongoDB at ${MONGODB_URI}`);
//     app.listen(PORT, () => {
//       console.log(
//         `Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`,
//       );
//     });
//   })
//   .catch((err) => {
//     console.error(`MongoDB connection error: ${err.message}`);
//     process.exit(1);
//   });

module.exports = app;
