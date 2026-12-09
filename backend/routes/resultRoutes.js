const express = require("express");
const router = express.Router();
const { createResult, getResultsByTestId } = require("../services/resultService");

router.get("/:testId", async (req, res) => {
  try {
    const data = await getResultsByTestId(parseInt(req.params.testId, 10));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Sonuclar getirilemedi." });
  }
});

router.post("/", async (req, res) => {
  try {
    const created = await createResult(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Sonuc eklenemedi." });
  }
});

module.exports = router;