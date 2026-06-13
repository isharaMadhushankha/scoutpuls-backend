// ScoutPuls Server Entry Point
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const scoutRoutes = require("./src/routes/scoutRoutes");
const newsRoutes = require("./src/routes/newsRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for static web apps domain
app.use(cors());

// Configure JSON and URL-Encoded parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Route
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", message: "ScoutPuls Backend is running!" });
});

// Mount routes
app.use("/api/scouts", scoutRoutes);
app.use("/api/news", newsRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err.stack);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
