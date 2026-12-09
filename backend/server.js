const express = require("express");
const cors = require("cors");
require("dotenv").config();

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET tanimli degil. backend/.env dosyasina ekleyin.");
  process.exit(1);
}

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/userRoutes");
const classRoutes = require("./routes/classRoutes");
const studentRoutes = require("./routes/studentRoutes");
const testRoutes = require("./routes/testRoutes");
const resultRoutes = require("./routes/resultRoutes");

const scannerRoutes = require("./routes/scanner");

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get("/", (req, res) => {
  res.send("Backend calisiyor.");
});

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/classes", classRoutes);
app.use("/students", studentRoutes);
app.use("/tests", testRoutes);
app.use("/results", resultRoutes);
app.use("/scanner", scannerRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server ${PORT} portunda calisiyor.`);
});