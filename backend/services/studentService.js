const { connectDB } = require("../db");

async function getAllStudents() {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT S.*, C.grade_and_section
    FROM STUDENTS S
    INNER JOIN CLASSES C ON S.class_id = C.class_id
    ORDER BY S.student_id DESC
  `);
  return rows;
}

async function getStudentsByClassId(classId) {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT * FROM STUDENTS
    WHERE class_id = ?
    ORDER BY full_name ASC
  `, [classId]);
  return rows;
}

async function createStudent(data) {
  const { class_id, full_name, student_no, is_at_risk } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO STUDENTS (class_id, full_name, student_no, is_at_risk) VALUES (?, ?, ?, ?)",
    [class_id, full_name, student_no, is_at_risk ?? 0]
  );

  const [newStudent] = await pool.execute("SELECT * FROM STUDENTS WHERE student_id = ?", [result.insertId]);
  return newStudent[0];
}

module.exports = {
  getAllStudents,
  getStudentsByClassId,
  createStudent,
};