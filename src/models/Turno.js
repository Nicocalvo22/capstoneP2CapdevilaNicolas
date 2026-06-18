const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const turnoSchema = new Schema({
    fecha: {type: Date, required: true},
    estado: {type: String, default: "Pendiente", enum: ["Pendiente","Enviado","Cancelado"]},
    paciente: {type: mongoose.Schema.Types.ObjectId, ref: "Usuario"},
    profesional: {type: mongoose.Schema.Types.ObjectId, ref: "Profesional"},
})

module.exports = mongoose.model("Turno", turnoSchema)