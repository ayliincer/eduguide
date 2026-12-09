const { connectDB } = require("../db");

async function getAllUsers() {
  const pool = await connectDB();
  const [rows] = await pool.execute("SELECT * FROM USERS ORDER BY user_id DESC");
  return rows;
}

async function createUser(data) {
  const { role, full_name, email, password_hash } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO USERS (role, full_name, email, password_hash) VALUES (?, ?, ?, ?)",
    [role, full_name, email, password_hash]
  );

  const [newUser] = await pool.execute("SELECT * FROM USERS WHERE user_id = ?", [result.insertId]);
  return newUser[0];
}

module.exports = {
  getAllUsers,
  createUser,
};