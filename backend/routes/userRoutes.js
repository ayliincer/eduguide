const express = require("express");
const router = express.Router();
const { getAllUsers, createUser } = require("../services/userService");

router.get("/", async (req, res) => {
  try {
    const data = await getAllUsers();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Kullanicilar getirilemedi." });
  }
});

router.post("/", async (req, res) => {
  try {
    const created = await createUser(req.body);
    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Kullanici eklenemedi." });
  }
});

module.exports = router;