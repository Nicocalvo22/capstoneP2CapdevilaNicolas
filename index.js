const app = require("./app");
const dotenv = require("dotenv");

dotenv.config()

const port = process.env.PORT

app.listen(port || 4000, ()=>{
    console.log(`Servidor corriendo en el puerto ${port}`)
})