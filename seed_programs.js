const { connectToDatabase, sql, blobContainerClient } = require("./src/config/azureConfig");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const PROGRAMS_DATA = [
  {
    name: "Sigithi Scouting Program",
    ageGroup: "5 - 7 Years",
    description: "Introduces young children to the scouting movement through play, social skills, and creative exercises.",
    defaultFileName: "Sigithi_Scout_Handbook.txt",
    defaultFileContent: "Official Sigithi Scout Training Handbook.\nFocuses on basic social skills, working in small packs, and simple outdoor games.",
    syllabus: [
      "Understand the Sigithi Scout Law",
      "Learn to work in small packs",
      "Perform basic safety drills",
      "Participate in drawing and coloring games"
    ],
    defaultImage: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=400"
  },
  {
    name: "Cub Scouting Program",
    ageGroup: "7 - 11 Years",
    description: "For young children aged 7 to 11. Focuses on character development, basic safety, and team play through star badges.",
    localFilePath: "../frontend/public/Cub_Scout_Handbook.txt",
    defaultFileName: "Cub_Scout_Handbook.txt",
    syllabus: [
      "Understand the Cub Scout Promise and Law",
      "Learn basic scouting knots: Reef Knot, Clove Hitch",
      "Earn the Bronze, Silver, and Gold Star proficiency milestones",
      "Participate in outdoor nature walks and flag ceremonies"
    ],
    defaultImage: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=400"
  },
  {
    name: "Junior Scouting Program",
    ageGroup: "11 - 15 Years",
    description: "For standard scouts aged 11 to 15. The core training track covering survival craft, outdoor camping, navigation, and pioneering.",
    localFilePath: "../frontend/public/Standard_Scout_Handbook.txt",
    defaultFileName: "Junior_Scout_Handbook.txt",
    syllabus: [
      "Master standard pioneering lashings",
      "Demonstrate basic First Aid & emergency care skills",
      "Map reading and compass navigation",
      "Participate in patrol campouts"
    ],
    defaultImage: "https://images.unsplash.com/photo-1533240332313-0db49b439ad3?auto=format&fit=crop&q=80&w=400"
  },
  {
    name: "Senior Scouting Program",
    ageGroup: "15 - 18 Years",
    description: "For intermediate scouts aged 15 to 18. Advanced training track preparing scouts for leadership, community projects, and high-altitude hiking.",
    defaultFileName: "Senior_Scout_Handbook.txt",
    defaultFileContent: "Official Senior Scout Training Handbook.\nPrepares scouts for leadership roles, advanced campcraft, mapping, and the President's Scout Award.",
    syllabus: [
      "Plan and execute a patrol expedition",
      "Advanced wilderness survival and rescue techniques",
      "Coordinate troop-level service projects",
      "Prepare for the President's Scout Award evaluation"
    ],
    defaultImage: "https://images.unsplash.com/photo-1478131148053-26f547b08687?auto=format&fit=crop&q=80&w=400"
  },
  {
    name: "Rover Scouting Program",
    ageGroup: "18 - 26 Years",
    description: "For young adults aged 18 to 26. Focused on community service, disaster mitigation, vocational skills, and advanced wood badge training.",
    localFilePath: "../frontend/public/Rover_Scout_Manual.txt",
    defaultFileName: "Rover_Scout_Manual.txt",
    syllabus: [
      "Plan and execute a district-level community service project",
      "Complete advanced wilderness survival training",
      "Acquire wood badge leadership credentials",
      "Assist in Galle District disaster mitigation drills"
    ],
    defaultImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=400"
  }
];

// Helper to upload a buffer to Azure Blob Storage
async function uploadBuffer(buffer, blobName, contentType = "text/plain") {
  if (!blobContainerClient) {
    console.warn("  Blob Storage is offline. Skipping upload for:", blobName);
    return null;
  }
  try {
    const blockBlobClient = blobContainerClient.getBlockBlobClient(blobName);
    await blockBlobClient.upload(buffer, buffer.length, {
      blobHTTPHeaders: { blobContentType: contentType }
    });
    return blockBlobClient.url;
  } catch (error) {
    console.error(`  Error uploading ${blobName} to blob:`, error.message);
    return null;
  }
}

async function seedPrograms() {
  console.log("Connecting to database...");
  const pool = await connectToDatabase();
  if (!pool) {
    console.error("Database connection failed. Exiting.");
    process.exit(1);
  }

  try {
    // 1. Create table if not exists
    console.log("Ensuring 'Programs' table exists in SQL database...");
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Programs')
      BEGIN
        CREATE TABLE Programs (
          ProgramID INT IDENTITY(1,1) PRIMARY KEY,
          Name NVARCHAR(100) NOT NULL,
          AgeGroup NVARCHAR(50) NULL,
          Description NVARCHAR(MAX) NULL,
          ImageUrl VARCHAR(500) NULL,
          FileUrl VARCHAR(500) NULL,
          Syllabus NVARCHAR(MAX) NULL
        );
      END
    `);
    console.log("Programs table verified.");

    // 2. Clear table
    console.log("Clearing existing Programs...");
    await pool.request().query("DELETE FROM Programs;");

    // 3. Upload files and seed
    for (const prog of PROGRAMS_DATA) {
      console.log(`Processing Program: ${prog.name}...`);
      let fileBuffer;
      let contentType = "text/plain";

      if (prog.localFilePath && fs.existsSync(prog.localFilePath)) {
        fileBuffer = fs.readFileSync(prog.localFilePath);
      } else {
        fileBuffer = Buffer.from(prog.defaultFileContent || "");
      }

      // Upload handbook file to Blob Storage
      const blobPath = `programs/handbooks/${prog.defaultFileName}`;
      console.log(`  Uploading handbook to Blob: ${blobPath}`);
      const uploadedFileUrl = await uploadBuffer(fileBuffer, blobPath, contentType);
      const fileUrl = uploadedFileUrl || `/public/${prog.defaultFileName}`;

      // Insert program into database
      await pool.request()
        .input("Name", sql.NVarChar(100), prog.name)
        .input("AgeGroup", sql.NVarChar(50), prog.ageGroup)
        .input("Description", sql.NVarChar(sql.MAX), prog.description)
        .input("ImageUrl", sql.VarChar(500), prog.defaultImage)
        .input("FileUrl", sql.VarChar(500), fileUrl)
        .input("Syllabus", sql.NVarChar(sql.MAX), JSON.stringify(prog.syllabus))
        .query(`
          INSERT INTO Programs (Name, AgeGroup, Description, ImageUrl, FileUrl, Syllabus)
          VALUES (@Name, @AgeGroup, @Description, @ImageUrl, @FileUrl, @Syllabus);
        `);
      console.log(`  Successfully inserted ${prog.name} into database.`);
    }

    console.log("\nSeeding of programs completed successfully!");
  } catch (error) {
    console.error("Database seeding crashed:", error);
  } finally {
    await sql.close();
    process.exit(0);
  }
}

seedPrograms();
