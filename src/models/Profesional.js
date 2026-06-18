const mongoose = require("mongoose")
const Schema = mongoose.Schema;

const profesionalSchema = new Schema({
    nombre: {type: String, required:true},
    apellido: {type: String, required:true},
    especialidad: {type: String, required:true, enum: ["Medico Clinico","Cardiologia","Dermatologia","Pediatria","Oculista","Dentista"]}
})

module.exports = mongoose.model("Profesional", profesionalSchema);