const profesional = require("../models/Profesional")

// GETS

const obtenerProfesionales = async (req, res) => {
    try {
        const data = await profesional.find();
        res.status(200).json(data);

    } catch (err) {
        console.log(`Hubo un error al obtener los profesionales ${err}`);
        res.status(500).json({ message: "Error al obtener los profesionales" })
    }
}

const obtenerPorId = async (req, res) => {
    try {
        const id = req.params.id;
        const data = await profesional.findById(id);
        if (data === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }
        res.status(200).json({ data });

    } catch (err) {
        console.log(`Hubo un error al obtener el profesional ${err}`);
        res.status(500).json({ message: "Error al obtener el profesional" })
    }
}

// POST

const registrarProfesional = async (req, res) => {
    try {
        const data = req.body
        await profesional.create(data);
        res.status(201).json({ message: "Profesional creado correctamente" });
        
    } catch (err) {
        console.log(`Error al crear profesional ${err}`);
        res.status(500).json({ message: "Error al crear nuevo profesional" })
    }
}

// PUT

const actualizarProfesional = async (req, res) => {
    try {
        const id = req.params.id;

        const updatedData = req.body;

        const newData = await profesional.findByIdAndUpdate(id, updatedData, {new: true, runValidators: true});
        if (newData === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }
        res.status(200).json({ message: "Profesional actualizado correctamente" });

    } catch (err) {
        console.log(`Error al actualizar el profesional ${err}`);
        res.status(500).json({ message: "Error al actualizar el profesional" })
    }
}

// DELETE

const eliminarPorId = async (req, res) => {
    try {
        const id = req.params.id
        const data = await profesional.findByIdAndDelete(id);
        
        if (data === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }
        
        res.status(200).json({ message: "Profesional eliminado correctamente" });

    } catch (err) {
        console.log(`Error al eliminar el profesional ${err}`);
        res.status(500).json({ message: "Error al eliminar el profesional" })
    }
}

module.exports = { obtenerProfesionales, obtenerPorId, registrarProfesional, actualizarProfesional, eliminarPorId};