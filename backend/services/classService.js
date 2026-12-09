const { connectDB } = require("../db");

async function getAllClasses() {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT C.*, U.full_name AS counselor_name
    FROM CLASSES C
    INNER JOIN USERS U ON C.user_id = U.user_id
    ORDER BY C.class_id DESC
  `);
  return rows;
}

async function createClass(data) {
  const { user_id, grade_and_section, school_year } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO CLASSES (user_id, grade_and_section, school_year) VALUES (?, ?, ?)",
    [user_id, grade_and_section, school_year]
  );

  const [newClass] = await pool.execute("SELECT * FROM CLASSES WHERE class_id = ?", [result.insertId]);
  return newClass[0];
}

module.exports = {
  getAllClasses,
  createClass,
};