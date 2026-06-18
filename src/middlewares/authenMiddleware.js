const jwt = require("jsonwebtoken");
const dotenv =  require("dotenv");
dotenv.config();

const authMiddleware = async (req, res, next) => {
    const secret = process.env.JWT_SECRET
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ message: "Token no encontrado, Acceso denegado." })
    }
    try {
        const decoded = jwt.verify(token, secret);
        req.user = decoded;

        next();
    } catch (err) {
        return res.status(401).json({ message: "Token invalido o expirado" })
    }
}

module.exports = authMiddleware;