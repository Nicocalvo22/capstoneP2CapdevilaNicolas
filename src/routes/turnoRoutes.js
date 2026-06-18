const { obtenerTurnos, obtenerPorId, registrarTurno, actualizarTurno, eliminarPorId } = require("../controllers/turnoController")
const autenticacion = require("../middlewares/authenMiddleware");
const autorizacion = require("../middlewares/authorMiddleware");
const express = require("express")
const router = express.Router();

router.post("/register", autenticacion, registrarTurno);
router.get("/", autenticacion, obtenerTurnos);
router.get("/:id", autenticacion, obtenerPorId);
router.put("/:id", autenticacion, actualizarTurno);
router.delete("/:id", autenticacion, autorizacion("admin"), eliminarPorId);

module.exports = router;