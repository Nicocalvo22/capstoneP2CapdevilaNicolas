const express = require("express");
const app = express();
const dotenv = require("dotenv");
const connectDB = require("./src/config/db")
const cors = require("cors");
const cookieParser = require("cookie-parser");
const usuarioRoutes = require("./src/routes/usuarioRoutes");
const profesionalRoutes = require("./src/routes/profesionalRoutes");
const turnosRoutes = require("./src/routes/turnoRoutes");

dotenv.config()

connectDB();

app.use(express.json());

app.use(express.static("public"));

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

app.use(cookieParser());

app.use("/usuarios", usuarioRoutes);
app.use("/profesionales", profesionalRoutes);
app.use("/turnos", turnosRoutes)

module.exports = app;