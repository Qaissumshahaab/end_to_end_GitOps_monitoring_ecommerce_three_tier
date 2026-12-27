const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const client = require("prom-client");

// Load environment variables
dotenv.config();

// Import application routes
const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const cartRoutes = require("./routes/cart");
const orderRoutes = require("./routes/orders");

const app = express();
//========================================
// prometheus metrics counter for http
//=========================================

const register = new client.Registry();

client.collectDefaultMetrics({
    register
});

const httpRequests = new client.Counter({

    name: "http_requests_total",

    help: "Total HTTP requests",

    labelNames: ["method", "status"]
});

register.registerMetric(httpRequests);


app.use((req, res, next) => {

    if (req.path === "/metrics") {
        return next();
    }

    res.on("finish", () => {

        httpRequests.inc({

            method: req.method,

            status: String(res.statusCode)

        });

    });

    next();
});


app.get("/metrics", async (req, res) => {

    res.set("Content-Type", register.contentType);

    res.end(await register.metrics());

});


// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

// Security headers
app.use(helmet());

// Configure CORS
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
  configuredOrigins.length > 0
    ? configuredOrigins
    : defaultDevOrigins;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// ==========================================
// REQUEST PARSING
// ==========================================

// JSON request size restriction
app.use(
  express.json({
    limit: "1mb",
  })
);

app.use(express.urlencoded({ extended: true }));



// ==========================================
// RATE LIMITING
// ==========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting before API routes
app.use("/api", apiLimiter);

// ==========================================
// HEALTH CHECK ENDPOINTS
// ==========================================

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

// ==========================================
// ROOT ENDPOINT
// ==========================================

app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "E-commerce API is running",
  });
});

// ==========================================
// API ENDPOINTS
// ==========================================

// Example API endpoint
app.get("/api/v1/status", (req, res) => {
  res.json({
    message: "Backend is running",
    status: "success",
  });
});

// Mount application routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// ==========================================
// 404 ROUTE NOT FOUND HANDLER
// ==========================================

// This MUST come after all application routes
app.use((req, res) => {
  res.status(404).json({
    message: `Not Found - ${req.originalUrl}`,
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

// This MUST be the last middleware
app.use((err, req, res, next) => {
  console.error("Error occurred:", err.message);

  const statusCode =
    err.statusCode || err.status || 500;

  res.status(statusCode).json({
    message:
      statusCode >= 500
        ? "Internal Server Error"
        : err.message,
    stack:
      process.env.NODE_ENV === "production"
        ? null
        : err.stack,
  });
});

// already tackle in server.js file:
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
