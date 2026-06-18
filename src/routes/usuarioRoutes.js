const { RegistrarUsuario, ObtenerUsuarios, obtenerPorId, actualizarUsuario, eliminarPorId, login } = require("../controllers/usuarioController");
const autenticacion = require("../middlewares/authenMiddleware");
const autorizacion = require("../middlewares/authorMiddleware");
const express = require("express");
const router = express.Router();

router.post("/register", RegistrarUsuario);
router.post("/login", login);
router.get("/", autenticacion, autorizacion("admin"), ObtenerUsuarios);
router.get("/:id", autenticacion, obtenerPorId);
router.put("/:id", autenticacion, actualizarUsuario);
router.delete("/:id", autenticacion, autorizacion("admin"), eliminarPorId);

module.exports = router;
