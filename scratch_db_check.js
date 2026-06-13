const { connectToDatabase, sql } = require("./src/config/azureConfig");

async function checkBadgesTable() {
  console.log("Connecting to database...");
  const pool = await connectToDatabase();
  if (!pool) {
    console.error("Could not connect to database.");
    process.exit(1);
  }

  try {
    console.log("Querying Badges table metadata...");
    const schemaResult = await pool.request().query(`
      SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'Badges';
    `);
    console.log("Badges Columns:", schemaResult.recordset);

    console.log("Querying all Badges...");
    const dataResult = await pool.request().query(`
      SELECT * FROM Badges;
    `);
    console.log("Badges Data:", dataResult.recordset);
  } catch (error) {
    console.error("Error querying schema:", error);
  } finally {
    await sql.close();
    process.exit(0);
  }
}

checkBadgesTable();
