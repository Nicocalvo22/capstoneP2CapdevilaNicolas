const usuario = require("../models/Usuario");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

dotenv.config();

// POST ------------

const RegistrarUsuario = async (req, res) => {
    try {
        const data = req.body;
        const email = data.email;

        if (data.rol === "admin") {
            return res.status(400).json({ message: "No puedes registrarte como administrador de este sistema" })
        }
        const existEmail = await usuario.findOne({ email })
        if (existEmail) {
            return res.status(400).json({ message: "Email ya registrado" })
        }

        const pwd = data.password;
        const hashedPwd = await bcrypt.hash(pwd, 10);

        data.password = hashedPwd;

        await usuario.create(data);
        
        res.status(201).json({ message: "Usuario creado, puedes iniciar sesión" });

    } catch (err) {
        console.log(`Error al crear usuario ${err}`);
        res.status(500).json({ message: "Error al crear nuevo usuario" })
    }
}

// GETS ------------

const ObtenerUsuarios = async (req, res) => {
    try {
        const data = await usuario.find();
        res.status(200).json({ data });

    } catch (err) {
        console.log(`Error al obtener usuarios ${err}`);
        res.status(500).json({ message: "Error al obtener los usuarios" })
    }
}

const obtenerPorId = async (req, res) => {
    try {
        const id = req.params.id;
        const idAuthUser = req.user.id;
        const rol = req.user.rol;

        if (id != idAuthUser && rol != "admin") {
            return res.status(403).json({ message: "Acceso Denegado" })
        }

        const data = await usuario.findById(id);
        if (data === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }
        res.status(200).json({ data });
    } catch (err) {
        console.log(`Error al obtener el usuario ${err}`);
        res.status(500).json({ message: "Error al obtener el usuario" })
    }
}

// PUT ------------

const actualizarUsuario = async (req, res) => {
    try {
        const id = req.params.id;
        const idAuthUser = req.user.id;
        const rol = req.user.rol;

        if (id != idAuthUser && rol != "admin") {
            return res.status(403).json({ message: "Acceso Denegado" })
        }

        const updatedData = req.body;

        if(updatedData.password) {
            return res.status(400).json({ message: "No puedes actualizar tu contraseña" })
        }

        const newData = await usuario.findByIdAndUpdate(id, updatedData, {new: true});
        if (newData === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }

        res.status(200).json({ message: "Usuario actualizado correctamente" });
    } catch (err) {
        console.log(`Error al actualizar el usuario ${err}`);
        res.status(500).json({ message: "Error al actualizar el usuario" })
    }
}

// DELETE ------------

const eliminarPorId = async (req, res) => {
    try {
        const id = req.params.id
        const esAdmin = await usuario.findById(id)

        if (esAdmin === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }

        if (req.user.sub === req.params.id) {
            return res.status(400).json({ message: "No puedes eliminar tu usuario." })
        }

        if (esAdmin.rol === "admin") {
            return res.status(400).json({ message: "No podes eliminar otros usuarios con el rol de Administrador" })
        }

        const data = await usuario.findByIdAndDelete(id);

        res.status(200).json({ message: "Usuario eliminado correctamente" });
    } catch (err) {
        console.log(`Error al eliminar el usuario ${err}`);
        res.status(500).json({ message: "Error al eliminar el usuario" })
    }
}

// LOGIN

const generarToken = (usuario) => {
    
    const payload = {
        sub: usuario._id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol
    };

    const secret = process.env.JWT_SECRET;

    const opciones = {
        expiresIn: "1h"
    };

    const token = jwt.sign(payload, secret, opciones);
    return token;
}

const login = async (req, res) => {
    try {
        const data = req.body;

        const email = data.email;
        const pwd = data.password;

        const user = await usuario.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "Email no encontrado" })
        }

        const pwdValida = await bcrypt.compare(pwd, user.password);
        if (!pwdValida) {
            return res.status(401).json({ message: "Contraseña Incorrecta" })
        }

        const token = generarToken(user);

        res.cookie("token", token, { httpOnly: true }).status(200).json({ message: "Login exitoso", id: user._id, rol: user.rol });

        
    } catch (err) {
        console.log("Error en el login " + err);
        res.status(500).json({ message: `Error en el login ${err}` })
    }
}

// Exportamos las funciones para el usuarioRoutes

module.exports = { RegistrarUsuario, ObtenerUsuarios, obtenerPorId, actualizarUsuario, eliminarPorId, login, generarToken };