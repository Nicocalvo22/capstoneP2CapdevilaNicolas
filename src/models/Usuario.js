const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const usuarioSchema = new Schema({
    nombre: {type: String, required: true},
    apellido: {type: String, required: true},
    email: {type: String, required: true},
    password: {type: String, required: true},
    rol: {type: String, required: true, default: "cliente", enum: ["admin", "cliente"]}
})

module.exports = mongoose.model("Usuario", usuarioSchema);