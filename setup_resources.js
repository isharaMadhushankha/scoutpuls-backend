const { BlobServiceClient } = require("@azure/storage-blob");
const { connectToDatabase, sql } = require("./src/config/azureConfig");
require("dotenv").config();

async function runSetup() {
  console.log("=== STARTING SCOUTPULS DATABASE & BLOB SETUP ===");

  // 1. Setup SQL Database Tables
  console.log("\nConnecting to Azure SQL Database...");
  const pool = await connectToDatabase();
  if (!pool) {
    console.error("❌ Failed to connect to Azure SQL Database. Please check your credentials in .env.");
    process.exit(1);
  }

  try {
    // Drop ScoutBadges first if it exists, to prevent foreign key constraints
    console.log("Dropping ScoutBadges and Badges tables for clean setup...");
    await pool.request().query(`
      IF EXISTS (SELECT * FROM sys.tables WHERE name = 'ScoutBadges') DROP TABLE ScoutBadges;
      IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Badges') DROP TABLE Badges;
      IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Scouts') DROP TABLE Scouts;
      IF EXISTS (SELECT * FROM sys.tables WHERE name = 'News') DROP TABLE News;
    `);

    // Scouts Table
    console.log("Creating 'Scouts' table...");
    await pool.request().query(`
      CREATE TABLE Scouts (
        ScoutID INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(100) NOT NULL,
        TroopNo NVARCHAR(100) NOT NULL,
        ProfileImageUrl VARCHAR(500) NULL,
        Status NVARCHAR(50) DEFAULT 'Absent',
        CreatedAt DATETIME DEFAULT GETDATE()
      );
    `);
    console.log("-> 'Scouts' table created.");

    // Badges Table
    console.log("Creating 'Badges' table with IDENTITY property...");
    await pool.request().query(`
      CREATE TABLE Badges (
        BadgeID INT IDENTITY(1,1) PRIMARY KEY,
        BadgeName NVARCHAR(200) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        IconUrl VARCHAR(500) NULL,
        Category NVARCHAR(100) NULL
      );
    `);
    console.log("-> 'Badges' table created.");

    // ScoutBadges Junction Table
    console.log("Creating 'ScoutBadges' table...");
    await pool.request().query(`
      CREATE TABLE ScoutBadges (
        ScoutID INT FOREIGN KEY REFERENCES Scouts(ScoutID) ON DELETE CASCADE,
        BadgeID INT FOREIGN KEY REFERENCES Badges(BadgeID) ON DELETE CASCADE,
        PRIMARY KEY (ScoutID, BadgeID)
      );
    `);
    console.log("-> 'ScoutBadges' table created.");

    // Programs Table (Drop and recreate to be clean)
    console.log("Dropping and creating 'Programs' table...");
    await pool.request().query(`
      IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Programs') DROP TABLE Programs;
      CREATE TABLE Programs (
        ProgramID INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(100) NOT NULL,
        AgeGroup NVARCHAR(50) NULL,
        Description NVARCHAR(MAX) NULL,
        ImageUrl VARCHAR(500) NULL,
        FileUrl VARCHAR(500) NULL,
        Syllabus NVARCHAR(MAX) NULL
      );
    `);
    console.log("-> 'Programs' table created.");

    // News Table
    console.log("Creating 'News' table...");
    await pool.request().query(`
      CREATE TABLE News (
        id INT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(200) NOT NULL,
        content NVARCHAR(MAX) NULL,
        created_at DATETIME DEFAULT GETDATE()
      );
    `);
    console.log("-> 'News' table created.");

    console.log("✅ All SQL tables created successfully with correct properties.");
  } catch (err) {
    console.error("❌ SQL Table creation failed:", err.message);
  }

  // 2. Setup Blob Storage Container
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = "scoutpuls-media";

  if (!connectionString) {
    console.warn("⚠️ AZURE_STORAGE_CONNECTION_STRING is missing in .env. Skipping Blob Container setup.");
  } else {
    console.log("\nConnecting to Azure Blob Storage...");
    try {
      const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
      const containerClient = blobServiceClient.getContainerClient(containerName);

      console.log(`Ensuring container '${containerName}' exists with public container-level read access...`);
      const createResponse = await containerClient.createIfNotExists({ access: "container" });
      
      if (createResponse.succeeded) {
        console.log(`✅ Container '${containerName}' created successfully.`);
      } else {
        console.log(`✅ Container '${containerName}' already exists.`);
      }
    } catch (err) {
      console.error("❌ Blob Container setup failed:", err.message);
    }
  }

  console.log("\n=== SETUP WORKFLOW COMPLETED ===");
  await sql.close();
  process.exit(0);
}

runSetup();
