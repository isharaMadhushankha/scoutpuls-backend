const { connectToDatabase, sql } = require("./src/config/azureConfig");

async function listTables() {
  console.log("Connecting to database...");
  const pool = await connectToDatabase();
  if (!pool) {
    console.error("Could not connect to database.");
    process.exit(1);
  }

  try {
    console.log("Listing tables...");
    const result = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_TYPE = 'BASE TABLE';
    `);
    console.log("Tables in database:", result.recordset);
  } catch (error) {
    console.error("Error listing tables:", error);
  } finally {
    await sql.close();
    process.exit(0);
  }
}

listTables();
