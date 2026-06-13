const { getPool, sql, blobContainerClient } = require("../config/azureConfig");
const SRI_LANKA_BADGES = require("../config/badgesData");

// Fetch all scouts and construct an array of their earned badges
exports.getAllScouts = async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      // Return a temporary mock set if DB is not connected so the client is still functional during setup
      console.warn("Database pool is offline, falling back to mock scouts.");
      return res.status(200).json([
        {
          id: 1,
          name: "Dineth Perera",
          troopNo: "Sri Sumangala College, Hikkaduwa",
          profileImageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
          createdAt: new Date().toISOString(),
          status: "Present",
          badges: [
            { id: 1, name: "Membership Badge (සාමාජික පදක්කම)", description: "First rank. Covers promise, law, salute, sign, knots.", iconUrl: "https://img.icons8.com/color/96/scout-sign.png", category: "Milestone" }
          ]
        }
      ]);
    }

    const result = await pool.request().query(`
      SELECT s.ScoutID, s.Name, s.TroopNo, s.ProfileImageUrl, s.CreatedAt, s.Status,
             b.BadgeID, b.BadgeName, b.Description, b.IconUrl, b.Category
      FROM Scouts s
      LEFT JOIN ScoutBadges sb ON s.ScoutID = sb.ScoutID
      LEFT JOIN Badges b ON sb.BadgeID = b.BadgeID
      ORDER BY s.CreatedAt DESC;
    `);

    // Group rows by scout ID
    const scoutsMap = {};
    result.recordset.forEach(row => {
      if (!scoutsMap[row.ScoutID]) {
        scoutsMap[row.ScoutID] = {
          id: row.ScoutID,
          name: row.Name,
          troopNo: row.TroopNo,
          profileImageUrl: row.ProfileImageUrl,
          createdAt: row.CreatedAt,
          status: row.Status || "Absent",
          badges: []
        };
      }
      if (row.BadgeID) {
        scoutsMap[row.ScoutID].badges.push({
          id: row.BadgeID,
          name: row.BadgeName,
          description: row.Description,
          iconUrl: row.IconUrl,
          category: row.Category
        });
      }
    });

    res.status(200).json(Object.values(scoutsMap));
  } catch (error) {
    console.error("Error in getAllScouts:", error);
    res.status(500).json({ error: "Failed to fetch scouts. " + error.message });
  }
};

// Fetch all available badges and awards (with optional category groups)
exports.getAllBadges = async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, falling back to mock badges catalog.");
      return res.status(200).json(SRI_LANKA_BADGES.map(b => ({
        id: b.id,
        name: b.name,
        description: b.description,
        iconUrl: b.defaultIcon,
        category: b.category
      })));
    }

    const result = await pool.request().query(`
      SELECT BadgeID AS id, BadgeName AS name, Description AS description, IconUrl AS iconUrl, Category AS category
      FROM Badges
      ORDER BY BadgeID;
    `);

    res.status(200).json(result.recordset);
  } catch (error) {
    console.error("Error in getAllBadges:", error);
    res.status(500).json({ error: "Failed to fetch badges. " + error.message });
  }
};

// Enroll a new Scout (saves metadata to SQL and profile image to Azure Blob Storage)
exports.enrollScout = async (req, res) => {
  try {
    const { name, troopNo } = req.body;
    if (!name || !troopNo) {
      return res.status(400).json({ error: "Name and Troop Number are required." });
    }

    let profileImageUrl = "";

    // Upload to Azure Blob Storage if file is present
    if (req.file) {
      if (blobContainerClient) {
        const blobName = `${Date.now()}-${req.file.originalname}`;
        const blockBlobClient = blobContainerClient.getBlockBlobClient(blobName);
        
        await blockBlobClient.upload(req.file.buffer, req.file.buffer.length, {
          blobHTTPHeaders: { blobContentType: req.file.mimetype }
        });
        
        profileImageUrl = blockBlobClient.url;
      } else {
        console.warn("Blob Storage client is offline. Mocking public photo url.");
        profileImageUrl = `https://via.placeholder.com/150?text=${encodeURIComponent(name)}`;
      }
    } else {
      profileImageUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200";
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, completing mock enrollment.");
      const mockScout = {
        id: Math.floor(Math.random() * 1000) + 10,
        name,
        troopNo,
        profileImageUrl,
        createdAt: new Date().toISOString(),
        status: "Absent",
        badges: []
      };
      return res.status(201).json({ message: "Scout enrolled successfully (Mock Database)!", scout: mockScout });
    }

    const result = await pool.request()
      .input("Name", sql.VarChar(100), name)
      .input("TroopNo", sql.VarChar(50), troopNo)
      .input("ProfileImageUrl", sql.VarChar(500), profileImageUrl)
      .query(`
        INSERT INTO Scouts (Name, TroopNo, ProfileImageUrl)
        OUTPUT inserted.ScoutID, inserted.Name, inserted.TroopNo, inserted.ProfileImageUrl, inserted.CreatedAt, inserted.Status
        VALUES (@Name, @TroopNo, @ProfileImageUrl);
      `);

    const newScout = result.recordset[0];

    res.status(201).json({
      message: "Scout enrolled successfully!",
      scout: {
        id: newScout.ScoutID,
        name: newScout.Name,
        troopNo: newScout.TroopNo,
        profileImageUrl: newScout.ProfileImageUrl,
        createdAt: newScout.CreatedAt,
        status: newScout.Status || "Absent",
        badges: []
      }
    });
  } catch (error) {
    console.error("Error in enrollScout:", error);
    res.status(500).json({ error: "Failed to enroll scout. " + error.message });
  }
};

// Award a badge to a specific scout by inserting into ScoutBadges junction table
exports.awardBadge = async (req, res) => {
  try {
    const { scoutId, badgeId } = req.body;
    if (!scoutId || !badgeId) {
      return res.status(400).json({ error: "Scout ID and Badge ID are required." });
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline. Awarding badge in mock environment.");
      return res.status(200).json({ message: "Badge awarded successfully (Mock Database)!" });
    }

    await pool.request()
      .input("ScoutID", sql.Int, parseInt(scoutId))
      .input("BadgeID", sql.Int, parseInt(badgeId))
      .query(`
        IF NOT EXISTS (SELECT 1 FROM ScoutBadges WHERE ScoutID = @ScoutID AND BadgeID = @BadgeID)
        BEGIN
          INSERT INTO ScoutBadges (ScoutID, BadgeID)
          VALUES (@ScoutID, @BadgeID);
        END
      `);

    res.status(200).json({ message: "Badge awarded successfully!" });
  } catch (error) {
    console.error("Error in awardBadge:", error);
    res.status(500).json({ error: "Failed to award badge. " + error.message });
  }
};

// Delete a Scout by id
exports.deleteScout = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "Scout ID is required." });
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline. Deleting scout in mock environment.");
      return res.status(200).json({ message: "Scout deleted successfully (Mock Database)." });
    }

    await pool.request()
      .input("ScoutID", sql.Int, parseInt(id))
      .query(`
        DELETE FROM Scouts WHERE ScoutID = @ScoutID;
      `);

    res.status(200).json({ message: "Scout deleted successfully." });
  } catch (error) {
    console.error("Error in deleteScout:", error);
    res.status(500).json({ error: "Failed to delete scout. " + error.message });
  }
};

// Update a Badge's details (Name, Description, Category, and optionally custom IconUrl)
exports.updateBadge = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, category } = req.body;

    if (!name || !category) {
      return res.status(400).json({ error: "Name and Category are required." });
    }

    let iconUrl = "";

    // Upload to Azure Blob Storage if file is present
    if (req.file) {
      if (blobContainerClient) {
        const blobName = `badges/custom-${Date.now()}-${req.file.originalname}`;
        const blockBlobClient = blobContainerClient.getBlockBlobClient(blobName);
        
        await blockBlobClient.upload(req.file.buffer, req.file.buffer.length, {
          blobHTTPHeaders: { blobContentType: req.file.mimetype }
        });
        
        iconUrl = blockBlobClient.url;
      } else {
        console.warn("Blob Storage client is offline. Mocking public badge icon url.");
        iconUrl = `https://via.placeholder.com/150?text=${encodeURIComponent(name)}`;
      }
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, completing mock update.");
      return res.status(200).json({ message: "Badge updated successfully (Mock Database)!", iconUrl: iconUrl || undefined });
    }

    let query = "";
    const request = pool.request()
      .input("BadgeID", sql.Int, parseInt(id))
      .input("BadgeName", sql.NVarChar(200), name)
      .input("Description", sql.NVarChar(sql.MAX), description || "")
      .input("Category", sql.NVarChar(100), category);

    if (iconUrl) {
      request.input("IconUrl", sql.VarChar(500), iconUrl);
      query = `
        UPDATE Badges
        SET BadgeName = @BadgeName,
            Description = @Description,
            Category = @Category,
            IconUrl = @IconUrl
        WHERE BadgeID = @BadgeID;
      `;
    } else {
      query = `
        UPDATE Badges
        SET BadgeName = @BadgeName,
            Description = @Description,
            Category = @Category
        WHERE BadgeID = @BadgeID;
      `;
    }

    await request.query(query);

    res.status(200).json({ message: "Badge updated successfully!", iconUrl: iconUrl || undefined });
  } catch (error) {
    console.error("Error in updateBadge:", error);
    res.status(500).json({ error: "Failed to update badge. " + error.message });
  }
};

// Fetch all dynamic programs
exports.getAllPrograms = async (req, res) => {
  try {
    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, falling back to mock programs list.");
      return res.status(200).json([
        { id: 1, name: "Cub Scouting Program", ageGroup: "7 - 11 Years", description: "Mock Cub Scouting Program", imageUrl: "", fileUrl: "", syllabus: [] }
      ]);
    }

    const result = await pool.request().query(`
      SELECT ProgramID AS id, Name AS name, AgeGroup AS ageGroup, Description AS description, ImageUrl AS imageUrl, FileUrl AS fileUrl, Syllabus AS syllabus
      FROM Programs
      ORDER BY ProgramID;
    `);

    // Parse the Syllabus JSON string back to an array for the frontend
    const programs = result.recordset.map(row => {
      let parsedSyllabus = [];
      try {
        parsedSyllabus = JSON.parse(row.syllabus || "[]");
      } catch (err) {
        console.error("Error parsing syllabus JSON:", err);
      }
      return {
        ...row,
        syllabus: parsedSyllabus
      };
    });

    res.status(200).json(programs);
  } catch (error) {
    console.error("Error in getAllPrograms:", error);
    res.status(500).json({ error: "Failed to fetch programs. " + error.message });
  }
};

// Update a program's details, cover image, and/or handbook file
exports.updateProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, ageGroup, description, syllabus } = req.body;

    if (!name || !ageGroup) {
      return res.status(400).json({ error: "Name and Age Group are required." });
    }

    let imageUrl = "";
    let fileUrl = "";

    // Access uploaded files via req.files
    const imageFile = req.files && req.files["image"] ? req.files["image"][0] : null;
    const documentFile = req.files && req.files["file"] ? req.files["file"][0] : null;

    if (blobContainerClient) {
      if (imageFile) {
        const imageBlobName = `programs/covers/${Date.now()}-${imageFile.originalname}`;
        const imageBlobClient = blobContainerClient.getBlockBlobClient(imageBlobName);
        await imageBlobClient.upload(imageFile.buffer, imageFile.buffer.length, {
          blobHTTPHeaders: { blobContentType: imageFile.mimetype }
        });
        imageUrl = imageBlobClient.url;
      }

      if (documentFile) {
        const fileBlobName = `programs/handbooks/${Date.now()}-${documentFile.originalname}`;
        const fileBlobClient = blobContainerClient.getBlockBlobClient(fileBlobName);
        await fileBlobClient.upload(documentFile.buffer, documentFile.buffer.length, {
          blobHTTPHeaders: { blobContentType: documentFile.mimetype }
        });
        fileUrl = fileBlobClient.url;
      }
    } else {
      if (imageFile) imageUrl = `https://via.placeholder.com/400?text=${encodeURIComponent(name)}`;
      if (documentFile) fileUrl = `/public/${documentFile.originalname}`;
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, completing mock update.");
      return res.status(200).json({ message: "Program updated successfully (Mock Database)!" });
    }

    // Prepare inputs
    const request = pool.request()
      .input("ProgramID", sql.Int, parseInt(id))
      .input("Name", sql.NVarChar(100), name)
      .input("AgeGroup", sql.NVarChar(50), ageGroup)
      .input("Description", sql.NVarChar(sql.MAX), description || "")
      .input("Syllabus", sql.NVarChar(sql.MAX), syllabus || "[]");

    let queryParts = [
      "Name = @Name",
      "AgeGroup = @AgeGroup",
      "Description = @Description",
      "Syllabus = @Syllabus"
    ];

    if (imageUrl) {
      request.input("ImageUrl", sql.VarChar(500), imageUrl);
      queryParts.push("ImageUrl = @ImageUrl");
    }

    if (fileUrl) {
      request.input("FileUrl", sql.VarChar(500), fileUrl);
      queryParts.push("FileUrl = @FileUrl");
    }

    const query = `
      UPDATE Programs
      SET ${queryParts.join(", ")}
      WHERE ProgramID = @ProgramID;
    `;

    await request.query(query);

    res.status(200).json({
      message: "Program updated successfully!",
      imageUrl: imageUrl || undefined,
      fileUrl: fileUrl || undefined
    });
  } catch (error) {
    console.error("Error in updateProgram:", error);
    res.status(500).json({ error: "Failed to update program. " + error.message });
  }
};

// Update a Scout's attendance status (Present or Absent)
exports.updateScoutStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || (status !== 'Present' && status !== 'Absent')) {
      return res.status(400).json({ error: "Status must be 'Present' or 'Absent'." });
    }

    const pool = getPool();
    if (!pool) {
      console.warn("Database pool is offline, completing mock update.");
      return res.status(200).json({ message: "Scout status updated (Mock Database)!" });
    }

    await pool.request()
      .input("ScoutID", sql.Int, parseInt(id))
      .input("Status", sql.NVarChar(20), status)
      .query(`
        UPDATE Scouts
        SET Status = @Status
        WHERE ScoutID = @ScoutID;
      `);

    res.status(200).json({ message: `Scout status updated to ${status} successfully!` });
  } catch (error) {
    console.error("Error in updateScoutStatus:", error);
    res.status(500).json({ error: "Failed to update scout status. " + error.message });
  }
};
