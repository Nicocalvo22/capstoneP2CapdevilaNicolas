const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const mongoUri = process.env.MONGO_URI;

const connectDB = async ()=>{
    try {
        await mongoose.connect(mongoUri);
        console.log("Conectado a MongoDB correctamente");

    } catch(err) {
        console.log(`Error al conectar con MongoDB ${err}`);
        process.exit(1);
    }
}

module.exports = connectDB;