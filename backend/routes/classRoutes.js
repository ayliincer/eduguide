const express = require("express");
const router = express.Router();
const { getAllClasses, createClass } = require("../services/classService");

router.get("/", async (req, res) => {
  try {
    const data = await getAllClasses();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Siniflar getirilemedi." });
  }
});

router.post("/", async (req, res) => {
  try {
    const created = await createClass(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Sinif eklenemedi." });
  }
});

module.exports = router;