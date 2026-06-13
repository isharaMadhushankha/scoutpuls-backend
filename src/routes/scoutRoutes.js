const express = require("express");
const router = express.Router();
const scoutController = require("../controllers/scoutController");
const multer = require("multer");

// Configure multer with in-memory buffer storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 4 * 1024 * 1024 } // Limit image size to 4MB
});

// GET /api/scouts - Retrieve all scouts and their badges
router.get("/", scoutController.getAllScouts);

// GET /api/scouts/badges - Retrieve all badges and awards
router.get("/badges", scoutController.getAllBadges);

// PUT /api/scouts/badges/:id - Update badge details and/or upload custom badge icon
router.put("/badges/:id", upload.single("icon"), scoutController.updateBadge);

// GET /api/scouts/programs - Retrieve all dynamic scouting programs
router.get("/programs", scoutController.getAllPrograms);

// PUT /api/scouts/programs/:id - Update a program's details and/or upload cover image and handbook file
router.put(
  "/programs/:id",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "file", maxCount: 1 }
  ]),
  scoutController.updateProgram
);

// POST /api/scouts - Enroll a new scout with an optional profile photo
router.post("/", upload.single("photo"), scoutController.enrollScout);

// POST /api/scouts/award - Award a badge to a scout
router.post("/award", scoutController.awardBadge);

// DELETE /api/scouts/:id - Remove a scout
router.delete("/:id", scoutController.deleteScout);

// PUT /api/scouts/:id/status - Update scout attendance status
router.put("/:id/status", scoutController.updateScoutStatus);

module.exports = router;
