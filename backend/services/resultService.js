const { connectDB } = require("../db");

async function createResult(data) {
  const { test_id, chooser_student_id, chosen_student_id, question_id } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO TEST_RESULTS (test_id, chooser_student_id, chosen_student_id, question_id) VALUES (?, ?, ?, ?)",
    [test_id, chooser_student_id, chosen_student_id || null, question_id]
  );

  const [newResult] = await pool.execute("SELECT * FROM TEST_RESULTS WHERE result_id = ?", [result.insertId]);
  return newResult[0];
}

async function getResultsByTestId(testId) {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT 
      TR.result_id,
      TR.test_id,
      TR.question_id,
      TR.recorded_at,
      CS.full_name AS chooser_student_name,
      CHS.full_name AS chosen_student_name
    FROM TEST_RESULTS TR
    INNER JOIN STUDENTS CS ON TR.chooser_student_id = CS.student_id
    LEFT JOIN STUDENTS CHS ON TR.chosen_student_id = CHS.student_id
    WHERE TR.test_id = ?
    ORDER BY TR.result_id DESC
  `, [testId]);
  return rows;
}

module.exports = {
  createResult,
  getResultsByTestId,
};