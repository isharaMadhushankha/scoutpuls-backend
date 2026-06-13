const { BlobServiceClient } = require("@azure/storage-blob");
require("dotenv").config();

async function listContainers() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) {
    console.error("AZURE_STORAGE_CONNECTION_STRING is not set in the .env file.");
    process.exit(1);
  }

  try {
    console.log("Connecting to Azure Blob Storage...");
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    
    console.log("Listing containers in storage account:");
    let i = 1;
    for await (const container of blobServiceClient.listContainers()) {
      console.log(`${i}. ${container.name} (Access type: ${container.properties.publicAccess || 'private'})`);
      i++;
    }
  } catch (error) {
    console.error("Error listing containers:", error);
  }
}

listContainers();
