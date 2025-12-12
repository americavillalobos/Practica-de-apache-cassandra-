const express = require("express");
const cassandra = require("cassandra-driver");
const path = require("path");
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Servir HTML
app.use(express.static(path.join(__dirname, "public")));

const client = new cassandra.Client({
    contactPoints: ["127.0.0.1"],
    localDataCenter: "datacenter1",
    keyspace: "demo"
});

// Usuarios en JSON para la tabla
app.get("/usuarios-json", async (req, res) => {
    try {
        const result = await client.execute("SELECT * FROM usuarios");
        res.json(result.rows);
    } catch (err) {
        res.send(err);
    }
});

// Página HTML de usuarios
app.get("/usuarios.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public/usuarios.html"));
});

// ---------------------- CRUD ----------------------

// CREATE
app.post("/crear", async (req, res) => {
    const { id, nombre, edad } = req.body;

    // Validación backend
    if (!id || id <= 0 || !nombre.trim() || !edad || edad <= 0) {
        return res.send("❌ Datos inválidos");
    }

    try {
        await client.execute(
            "INSERT INTO usuarios (id, nombre, edad) VALUES (?, ?, ?)",
            [parseInt(id), nombre, parseInt(edad)],
            { prepare: true }
        );
        res.redirect("/");
    } catch (err) {
        res.send(err);
    }
});

// UPDATE (nombre + edad)
app.post("/actualizar", async (req, res) => {
    const { id, nombre, edad } = req.body;

    // Validación
    if (!id || id <= 0 || !nombre.trim() || !edad || edad <= 0) {
        return res.send("❌ Datos inválidos");
    }

    try {
        await client.execute(
            "UPDATE usuarios SET nombre=?, edad=? WHERE id=?",
            [nombre, parseInt(edad), parseInt(id)],
            { prepare: true }
        );
        res.redirect("/");
    } catch (err) {
        res.send(err);
    }
});

// DELETE
app.post("/borrar", async (req, res) => {
    const { id } = req.body;

    if (!id || id <= 0) {
        return res.send("❌ ID inválido");
    }

    try {
        await client.execute(
            "DELETE FROM usuarios WHERE id=?",
            [parseInt(id)],
            { prepare: true }
        );
        res.redirect("/");
    } catch (err) {
        res.send(err);
    }
});

// ---------------------- OPERACIÓN AVANZADA ----------------------
app.post("/batch", async (req, res) => {
    const {
        id1, nombre1, edad1,
        id2, nombre2, edad2,
        id3, nombre3, edad3
    } = req.body;

    try {
        const queries = [
            {
                query: "INSERT INTO usuarios (id, nombre, edad) VALUES (?, ?, ?)",
                params: [parseInt(id1), nombre1, parseInt(edad1)]
            },
            {
                query: "INSERT INTO usuarios (id, nombre, edad) VALUES (?, ?, ?)",
                params: [parseInt(id2), nombre2, parseInt(edad2)]
            },
            {
                query: "INSERT INTO usuarios (id, nombre, edad) VALUES (?, ?, ?)",
                params: [parseInt(id3), nombre3, parseInt(edad3)]
            }
        ];

        await client.batch(queries, { prepare: true });

        res.redirect("/usuarios.html?batch=ok");

    } catch (err) {
        res.send(err);
    }
});
      app.post("/actividad", async (req, res) => {
    const { usuario_id, accion } = req.body;

    try {
        await client.execute(
            "INSERT INTO actividad (usuario_id, fecha, accion) VALUES (?, toTimestamp(now()), ?)",
            [parseInt(usuario_id), accion],
            { prepare: true }
        );

        res.redirect("/");
    } catch (err) {
        res.send(err);
    }
});

app.get("/actividad-json/:usuario_id", async (req, res) => {
    const { usuario_id } = req.params;

    try {
        const result = await client.execute(
            "SELECT * FROM actividad WHERE usuario_id = ? ORDER BY fecha DESC",
            [parseInt(usuario_id)],
            { prepare: true }
        );

        res.json(result.rows);
    } catch (err) {
        res.send(err);
    }
});

app.get("/actividad.html", (req, res) => {
    res.sendFile(path.join(__dirname, "public/actividad.html"));
});


// Servidor
app.listen(3000, () => {
    console.log("Servidor en http://localhost:3000");
});
