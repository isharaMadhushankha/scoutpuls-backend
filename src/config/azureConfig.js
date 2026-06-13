const sql = require("mssql");
const { BlobServiceClient } = require("@azure/storage-blob");
require("dotenv").config();

// SQL Connection Config
const sqlConfig = {
  user: process.env.SQL_USER,
  password: process.env.SQL_PASSWORD,
  database: process.env.SQL_DATABASE,
  server: process.env.SQL_SERVER,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  options: {
    encrypt: true, // Required for Azure SQL Database
    trustServerCertificate: false // Change to true if testing on localhost with self-signed certs
  }
};

let dbPool = null;

async function connectToDatabase() {
  try {
    if (!dbPool) {
      dbPool = await sql.connect(sqlConfig);
      console.log("Connected to Azure SQL Database successfully!");
    }
    return dbPool;
  } catch (error) {
    console.error("Database connection failed:", error);
    return null;
  }
}

// Trigger initial connection
connectToDatabase();

// Azure Blob Storage Configuration
const blobConnectionString = process.env.AZURE_STORAGE_CONNECTION_STRING || "";
const blobContainerName = "scoutpuls-media";

let blobContainerClient = null;

if (blobConnectionString) {
  try {
    const blobServiceClient = BlobServiceClient.fromConnectionString(blobConnectionString);
    blobContainerClient = blobServiceClient.getContainerClient(blobContainerName);
    console.log("Azure Blob Storage Client Configured for 'scoutpuls-media'");
  } catch (error) {
    console.error("Error configuring Blob Storage client:", error);
  }
}

module.exports = {
  sql,
  connectToDatabase,
  getPool: () => dbPool,
  blobContainerClient
};
