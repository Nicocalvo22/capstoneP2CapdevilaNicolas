const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
const { generarToken } = require("../src/controllers/usuarioController");

dotenv.config();

describe("Token", () => {
    test("Debe generar un token válido", () => {
        const payload = {
            _id: "1234567890",
            nombre: "Nicolas",
            apellido: "Capdevila",
            email: "example@example.com",
            rol: "cliente"
        }

        const token = generarToken(payload);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        expect(decoded.sub).toBe(payload._id);
        expect(decoded.nombre).toBe(payload.nombre);
        expect(decoded.apellido).toBe(payload.apellido);
        expect(decoded.email).toBe(payload.email);
        expect(decoded.rol).toBe(payload.rol);
    });
});