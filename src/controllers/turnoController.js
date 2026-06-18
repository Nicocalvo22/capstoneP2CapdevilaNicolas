const turno = require("../models/Turno");

// GETS

const obtenerTurnos = async (req, res) => {
    try {
        const rol = req.user.rol;
        if (rol === "cliente") {

            if (Object.keys(req.query).length > 0) {
                const data = await turno.find({ paciente: req.user.sub, ...req.query }).populate('profesional').populate('paciente');

                if (data.length <= 0) {
                    return res.status(200).json({ message: "Sin turnos con el o los filtros aplicados" })
                }

                return res.status(200).json(data);
            }
            const data = await turno.find({ paciente: req.user.sub }).populate('profesional').populate('paciente');
            res.status(200).json(data);
        }
        else if (rol === "admin") {
            if (Object.keys(req.query).length > 0) {
                const data = await turno.find(req.query).populate('profesional').populate('paciente');

                if (data.length <= 0) {
                    return res.status(200).json({ message: "Sin turnos con el o los filtros aplicados" })
                }

                return res.status(200).json(data);
            }
            const data = await turno.find().populate('profesional').populate('paciente');
            res.status(200).json(data);
        }
    } catch (err) {
        console.log(`Hubo un error al obtener los turnos ${err}`);
        res.status(500).json({ message: "Error al obtener los turnos" })
    }
}

const obtenerPorId = async (req, res) => {
    try {
        const rol = req.user.rol;
        if (rol === "cliente") {
            const id = req.params.id;
            const data = await turno.findById(id);
            if (data === null) {
                return res.status(404).json({ message: "ID no encontrado" })
            }
            if (data.paciente != req.user.sub) {
                return res.status(403).json({ message: "No puedes consultar un turno de otro paciente" })
            }
            res.status(200).json({ data });
            
        } else if (rol === "admin") {
            const id = req.params.id;
            const data = await turno.findById(id);
            if (data === null) {
                return res.status(404).json({ message: "ID no encontrado" })
            }
            res.status(200).json({ data });
        }
    
    } catch (err) {
        console.log(`Hubo un error al obtener el turno ${err}`);
        res.status(500).json({ message: "Error al obtener el turno" })
    }
}

// POST

const registrarTurno = async (req, res) => {
    try {
        const data = req.body
        const existeDuplicado = await turno.findOne({ fecha: data.fecha, profesional: data.profesional })
        if (existeDuplicado) {
            return res.status(400).json({ message: "Ya existe un turno con la misma fecha y profesional" })
        }
        await turno.create({ ...data, paciente: req.user.sub });
        res.status(201).json({ message: "Turno creado correctamente" });
        
    } catch (err) {
        console.log(`Error al crear turno ${err}`);
        res.status(500).json({ message: "Error al crear nuevo turno" })
    }
}

// PUT

const actualizarTurno = async (req, res) => {
    try {
        const id = req.params.id;
        const rol = req.user.rol;

        const turnoExistente = await turno.findById(id);
        if (turnoExistente != null) {
            if (rol === "cliente") {
                if (req.user.sub != turnoExistente.paciente) {
                    return res.status(403).json({ message: "No puedes modificar el turno de otro paciente" })
                }

                if (Object.keys(req.body).some(key => key !== "fecha" && key !== "estado")) {
                    return res.status(400).json({ message: "Solo puedes modificar la fecha o cancelar el turno" })
                }

                if (req.body.estado && req.body.estado !== "Cancelado") {
                    return res.status(400).json({ message: "Solo puedes cancelar el turno" })
                }

                // VALIDAR MISMA FECHA Y PROFESIONAL
                if (req.body.fecha) {
                    const existeDuplicado = await turno.findOne({ fecha: req.body.fecha, profesional: turnoExistente.profesional, _id: { $ne: id } })
                    if (existeDuplicado) {
                        return res.status(400).json({ message: "Ya existe un turno con la misma fecha y profesional" })
                    }
                }

                const updatedData = req.body;
                const newData = await turno.findByIdAndUpdate(id, updatedData, {new: true, runValidators: true});
                if (newData === null) {
                    return res.status(404).json({ message: "ID no encontrado" })
                }
                res.status(200).json({ message: "Turno actualizado correctamente" });
            } else if (rol === "admin") {

                // VALIDAR MISMA FECHA Y PROFESIONAL
                if (req.body.fecha) {
                    const existeDuplicado = await turno.findOne({ fecha: req.body.fecha, profesional: req.body.profesional || turnoExistente.profesional, _id: { $ne: id } })
                    if (existeDuplicado) {
                        return res.status(400).json({ message: "Ya existe un turno con la misma fecha y profesional" })
                    }
                }

                const updatedData = req.body;
                const newData = await turno.findByIdAndUpdate(id, updatedData, {new: true, runValidators: true});
                if (newData === null) {
                    return res.status(404).json({ message: "ID no encontrado" })
                }
                res.status(200).json({ message: "Turno actualizado correctamente" });
            }
        } else {
            return res.status(404).json({ message: "Turno no encontrado" })
        }
    } catch (err) {
        console.log(`Error al actualizar el turno ${err}`);
        res.status(500).json({ message: "Error al actualizar el turno" })
    }
}

// DELETE

const eliminarPorId = async (req, res) => {
    try {
        const id = req.params.id
        const data = await turno.findByIdAndDelete(id);
        
        if (data === null) {
            return res.status(404).json({ message: "ID no encontrado" })
        }
        
        res.status(200).json({ message: "Turno eliminado correctamente" });

    } catch (err) {
        console.log(`Error al eliminar el turno ${err}`);
        res.status(500).json({ message: "Error al eliminar el turno" })
    }
}

module.exports = { obtenerTurnos, obtenerPorId, registrarTurno, actualizarTurno, eliminarPorId };