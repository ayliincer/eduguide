const express = require("express");
const router = express.Router();
const {
  getAllStudents,
  getStudentsByClassId,
  createStudent,
} = require("../services/studentService");

router.get("/", async (req, res) => {
  try {
    const data = await getAllStudents();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Ogrenciler getirilemedi." });
  }
});

router.get("/class/:classId", async (req, res) => {
  try {
    const data = await getStudentsByClassId(parseInt(req.params.classId, 10));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Sinifa ait ogrenciler getirilemedi." });
  }
});

router.post("/", async (req, res) => {
  try {
    const created = await createStudent(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ogrenci eklenemedi." });
  }
});

module.exports = router;