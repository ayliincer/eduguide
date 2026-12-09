const fs = require("fs");
const path = require("path");
const { connectDB } = require("./db");

async function initDB() {
  try {
    const pool = await connectDB();
    const schemaPath = path.join(__dirname, "schema_mysql.sql");
    const sqlScript = fs.readFileSync(schemaPath, "utf8");

    const statements = sqlScript.split(";").filter(s => s.trim() !== "");
    
    for (let statement of statements) {
      await pool.execute(statement);
    }

    console.log("Tum tablolar basariyla olusturuldu.");
    process.exit(0);
  } catch (error) {
    console.error("Init DB hatasi:", error);
    process.exit(1);
  }
}

initDB();