const { connectDB } = require("../db");

async function getAllTests() {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT T.*, U.full_name AS created_by
    FROM TESTS T
    INNER JOIN USERS U ON T.user_id = U.user_id
    ORDER BY T.test_id DESC
  `);
  return rows;
}

async function createTest(data) {
  const { user_id, test_type, title, date_applied } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO TESTS (user_id, test_type, title, date_applied) VALUES (?, ?, ?, ?)",
    [user_id, test_type, title, date_applied || new Date()]
  );

  const [newTest] = await pool.execute("SELECT * FROM TESTS WHERE test_id = ?", [result.insertId]);
  return newTest[0];
}

async function createQuestion(data) {
  const { test_id, content, max_choices } = data;

  const pool = await connectDB();
  const [result] = await pool.execute(
    "INSERT INTO TEST_QUESTIONS (test_id, content, max_choices) VALUES (?, ?, ?)",
    [test_id, content, max_choices]
  );

  const [newQuestion] = await pool.execute("SELECT * FROM TEST_QUESTIONS WHERE question_id = ?", [result.insertId]);
  return newQuestion[0];
}

async function getQuestionsByTestId(testId) {
  const pool = await connectDB();
  const [rows] = await pool.execute(`
    SELECT * FROM TEST_QUESTIONS
    WHERE test_id = ?
    ORDER BY question_id ASC
  `, [testId]);
  return rows;
}

module.exports = {
  getAllTests,
  createTest,
  createQuestion,
  getQuestionsByTestId,
};