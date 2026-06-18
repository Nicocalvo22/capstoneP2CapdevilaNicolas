const { obtenerProfesionales, obtenerPorId, registrarProfesional, actualizarProfesional, eliminarPorId} = require("../controllers/profesionalController")
const autenticacion = require("../middlewares/authenMiddleware");
const autorizacion = require("../middlewares/authorMiddleware");
const express = require("express")
const router = express.Router();

router.post("/register", autenticacion, autorizacion("admin"), registrarProfesional);
router.get("/", autenticacion, obtenerProfesionales);
router.get("/:id", autenticacion, obtenerPorId);
router.put("/:id", autenticacion, autorizacion("admin"), actualizarProfesional);
router.delete("/:id", autenticacion, autorizacion("admin"), eliminarPorId);

module.exports = router;