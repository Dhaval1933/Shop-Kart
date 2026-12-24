const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const customerRoutes = require("./routes/customer.routes");
const productRoutes = require("./routes/product.routes");
const wishlistRoutes = require("./routes/wishlist.routes");
const cartRoutes = require("./routes/cart.routes");
const orderRoutes = require("./routes/order.routes");

const app = express();

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Enable CORS with credentials
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"];
  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  } else if (!origin) {
    res.header("Access-Control-Allow-Origin", "http://localhost:5173");
  } else {
    res.header("Access-Control-Allow-Origin", origin);
  }
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// Routes - support both /api prefix (for Vercel Services rewrites) and direct paths
app.get(["/api", "/"], (req, res) => {
  res.send("ShopKart Backend is running!");
});

// Cached MongoDB connection helper (retries cleanly on transient serverless failures)
let dbConnectPromise = null;

async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (!dbConnectPromise) {
    dbConnectPromise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then(() => {
        console.log("MongoDB connected");
      })
      .catch((err) => {
        dbConnectPromise = null;
        console.error("MongoDB connection error:", err.message);
        throw err;
      });
  }
  return dbConnectPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureDbConnected();
    next();
  } catch (err) {
    res.status(503).json({ success: false, message: "Database temporarily unavailable" });
  }
});

app.use(["/api/customers", "/customers"], customerRoutes);
app.use(["/api/products", "/products"], productRoutes);
app.use(["/api/wishlist", "/wishlist"], wishlistRoutes);
app.use(["/api/cart", "/cart"], cartRoutes);
app.use(["/api/orders", "/orders"], orderRoutes);

// Start server if executed directly
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  ensureDbConnected().catch(() => {});
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
