const express = require("express");
const router = express.Router();
const multer = require("multer");
const newsController = require("../controllers/newsController");

// Configure Multer for in-memory buffer storage (max size: 10MB)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// GET /api/news - Retrieve all news announcements
router.get("/", newsController.getAllNews);

// POST /api/news/voice-publish - Transcribe uploaded recording and save announcement
router.post("/voice-publish", upload.single("audio"), newsController.voicePublishNews);

module.exports = router;
