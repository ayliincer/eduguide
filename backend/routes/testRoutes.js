const express = require("express");
const router = express.Router();
const {
  getAllTests,
  createTest,
  createQuestion,
  getQuestionsByTestId,
} = require("../services/testService");

router.get("/", async (req, res) => {
  try {
    const data = await getAllTests();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Testler getirilemedi." });
  }
});

router.post("/", async (req, res) => {
  try {
    const created = await createTest(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Test eklenemedi." });
  }
});

router.get("/:testId/questions", async (req, res) => {
  try {
    const data = await getQuestionsByTestId(parseInt(req.params.testId, 10));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Sorular getirilemedi." });
  }
});

router.post("/questions", async (req, res) => {
  try {
    const created = await createQuestion(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Soru eklenemedi." });
  }
});

module.exports = router;