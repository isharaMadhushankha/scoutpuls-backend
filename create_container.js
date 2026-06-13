const { BlobServiceClient } = require("@azure/storage-blob");
require("dotenv").config();

async function createContainer() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = "scoutpuls-media";

  if (!connectionString) {
    console.error("AZURE_STORAGE_CONNECTION_STRING is missing in .env.");
    process.exit(1);
  }

  try {
    console.log("Connecting to Azure Blob Storage...");
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerClient = blobServiceClient.getContainerClient(containerName);

    console.log(`Creating container '${containerName}' as private container...`);
    // Create without specifying public access to comply with storage account policy
    const createResponse = await containerClient.create();
    
    console.log("✅ Container created successfully as private!", createResponse);
  } catch (error) {
    if (error.code === "ContainerAlreadyExists") {
      console.log(`✅ Container '${containerName}' already exists.`);
    } else {
      console.error("❌ Failed to create container:", error);
    }
  }
}

createContainer();
