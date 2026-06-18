# Sistema de Turnos Médicos — API REST

**Materia:** Programación 2  
**Institución:** Instituto Superior Santo Domingo, Córdoba, Argentina  
**Alumno:** Nicolás Capdevila

---

## Descripción

API REST para la gestión de turnos médicos. Permite registrar usuarios (pacientes), autenticarlos mediante JWT, y administrar profesionales y turnos. El sistema implementa control de acceso por roles: **admin** y **cliente**.

---

## Stack tecnológico

| Tecnología | Uso |
|---|---|
| Node.js + Express | Servidor HTTP y routing |
| MongoDB + Mongoose | Base de datos y modelos |
| bcryptjs | Hashing de contraseñas |
| jsonwebtoken | Autenticación JWT |
| cookie-parser | Lectura de cookies httpOnly |
| cors | Habilitación de CORS para el frontend |
| dotenv | Variables de entorno |
| Jest + Supertest | Testing unitario e integración |

---

## Arquitectura

El proyecto sigue una arquitectura **MVC** con separación de responsabilidades inspirada en Clean Architecture:

```
backend/
├── index.js              # Entry point (servidor)
├── app.js                # Configuración de Express
├── public/               # Cliente web estático servido por Express
│   ├── index.html        # SPA (login, register, dashboards)
│   ├── styles.css        # Estilos
│   └── app.js            # Lógica del cliente (vanilla JS)
├── src/
│   ├── config/           # Conexión a la base de datos
│   ├── models/           # Esquemas Mongoose (Usuario, Profesional, Turno)
│   ├── controllers/      # Lógica de negocio
│   ├── routes/           # Definición de rutas
│   ├── middlewares/      # Autenticación y autorización
└── tests/                # Tests unitarios y de integración
```

> **Deuda técnica:** La capa `services/` fue planificada para aislar la lógica de negocio de los controllers, pero no se implementó por tiempo. Actualmente la lógica esta implementada directamente en los controllers.

---

## Modelos

### Usuario
| Campo | Tipo | Detalle |
|---|---|---|
| nombre | String | Requerido |
| apellido | String | Requerido |
| email | String | Único, requerido |
| password | String | Hasheada con bcryptjs |
| rol | String | `"admin"` o `"cliente"` |

### Profesional
| Campo | Tipo | Detalle |
|---|---|---|
| nombre | String | Requerido |
| apellido | String | Requerido |
| especialidad | String | Enum    `"Medico Clinico"`,`"Cardiologia"`,`"Dermatologia"`,`"Pediatria"`,`"Oculista"`,`"Dentista"` |

### Turno
| Campo | Tipo | Detalle |
|---|---|---|
| fecha | Date | Requerido |
| estado | String | `"Pendiente"`, `"Confirmado"`, `"Cancelado"` |
| paciente | ObjectId | Ref a Usuario |
| profesional | ObjectId | Ref a Profesional |

---

## Autenticación

La autenticación usa **JWT almacenado en cookie httpOnly**. Al hacer login, el servidor setea la cookie automáticamente. El cliente no maneja el token directamente.

- Rutas públicas: `POST /usuarios/register`, `POST /usuarios/login`
- Rutas protegidas: requieren cookie válida (verificada por middleware)
- Rutas de admin: requieren cookie válida + rol `admin`

---

## Endpoints

### Usuarios

| Método | Ruta | Rol requerido | Descripción |
|---|---|---|---|
| POST | `/usuarios/register` | Público | Registra un nuevo usuario |
| POST | `/usuarios/login` | Público | Autentica al usuario y setea la cookie JWT |
| GET | `/usuarios` | Autenticado | Lista usuarios (admin ve todos, cliente solo el propio) |
| GET | `/usuarios/:id` | Autenticado | Obtiene un usuario por ID |
| PUT | `/usuarios/:id` | Autenticado | Actualiza un usuario |
| DELETE | `/usuarios/:id` | Autenticado | Elimina un usuario |

### Profesionales

| Método | Ruta | Rol requerido | Descripción |
|---|---|---|---|
| GET | `/profesionales` | Autenticado | Lista todos los profesionales |
| GET | `/profesionales/:id` | Autenticado | Obtiene un profesional por ID |
| POST | `/profesionales` | Admin | Crea un nuevo profesional |
| PUT | `/profesionales/:id` | Admin | Actualiza un profesional |
| DELETE | `/profesionales/:id` | Admin | Elimina un profesional |

### Turnos

| Método | Ruta | Rol requerido | Descripción |
|---|---|---|---|
| POST | `/turnos/register` | Autenticado | Crea un nuevo turno |
| GET | `/turnos` | Autenticado | Lista turnos (filtrados por rol en el controller) |
| GET | `/turnos/:id` | Autenticado | Obtiene un turno por ID |
| PUT | `/turnos/:id` | Autenticado | Actualiza un turno |
| DELETE | `/turnos/:id` | Autenticado | Elimina un turno |

---

## Cliente web estático (`public/`)

La carpeta `public/` contiene un cliente web vanilla (HTML + CSS + JS) servido directamente por Express mediante `express.static("public")`. Funciona como frontend alternativo al de React y consume la misma API REST.

```
public/
├── index.html    # SPA de una sola página (login, register, dashboards)
├── styles.css    # Estilos del cliente
└── app.js        # Lógica del cliente (fetch a la API, manipulación del DOM)
```

### Vistas incluidas

| Vista | Descripción |
|---|---|
| Login | Formulario de inicio de sesión con validación de campos |
| Register | Formulario de registro (nombre, apellido, email, contraseña) |
| Dashboard cliente | Listado de turnos propios, formulario para reservar y cancelar turnos |
| Dashboard admin | Tabs para gestionar turnos, profesionales y usuarios (CRUD completo) |

El servidor detecta el rol del usuario a través del JWT en la cookie y el cliente muestra el dashboard correspondiente (`#client-dashboard` o `#admin-dashboard`).

Para acceder: iniciar el servidor y navegar a `http://localhost:4000`.

---

## Variables de entorno

Crear un archivo `.env` en la raíz del backend con las siguientes variables:

```
PORT=4000
MONGO_URI=mongodb://...
JWT_SECRET=tu_secreto_aqui
```

---

## Instalación y uso

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env   # o crear .env manualmente

# Iniciar el servidor
node index.js
```

Una vez iniciado el servidor:

- **API REST:** `http://localhost:4000/usuarios`, `/profesionales`, `/turnos`
- **Cliente web:** `http://localhost:4000` (sirve `public/index.html`)

---

## Testing

```bash
npm test
```

### Tests incluidos

| Archivo | Tipo | Qué testea |
|---|---|---|
| `tests/token.test.js` | Unitario | Función `generarToken()` |
| `tests/registro.test.js` | Integración | Endpoint `POST /usuarios/register` con Supertest |
