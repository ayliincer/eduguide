const mysql = require("mysql2/promise");
require("dotenv").config();

const config = {
  host: process.env.DB_SERVER || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_DATABASE || "edu_db",
};

let pool;

async function connectDB() {
  try {
    if (pool) return pool;
    pool = mysql.createPool(config);
    console.log("MySQL (XAMPP) baglantisi basarili.");
    return pool;
  } catch (error) {
    console.error("MySQL baglanti hatasi:", error);
    throw error;
  }
}

module.exports = {
  mysql,
  connectDB,
};