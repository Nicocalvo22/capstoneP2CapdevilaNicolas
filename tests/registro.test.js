const app = require("../app");
const supertest = require("supertest");
const mongoose = require("mongoose");

describe("Registro de Usuario", () => {
    test("Debe registrar un nuevo usuario", async () => {
        const newUser = {
            nombre: "Test",
            apellido: "User",
            email: "testser@example.com",
            password: "password123",
            rol: "cliente"
        };

        const response = await supertest(app)
            .post("/usuarios/register")
            .send(newUser)
            .expect(201);
    });
});

afterAll(async () => {
    await mongoose.connection.close();
});