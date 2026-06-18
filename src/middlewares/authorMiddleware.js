const verificarRol = (rolRequerido) => {
    return (req, res, next) => {
        const rolActual = req.user.rol;
        if (rolActual != rolRequerido) {
            return res.status(403).json({ message: "No estas autorizado a acceder a este recurso" })
        }

        next();
    }
}

module.exports = verificarRol;