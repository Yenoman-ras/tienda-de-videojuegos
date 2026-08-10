const express = require('express');
const Datastore = require('@seald-io/nedb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
app.use(express.json());

const JWT_SECRET = "clave_secreta_para_mi_tienda_de_videojuegos_12345";

// Base de datos en archivos independientes simples
const dbJuegos = new Datastore({ filename: 'juegos.db', autoload: true });
const dbUsuarios = new Datastore({ filename: 'usuarios.db', autoload: true });

// --- ACCESOS UNIVERSALES ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'tienda.html'));
});

app.get('/api/videojuegos', (req, res) => {
    res.sendFile(path.join(__dirname, 'tienda.html'));
});

// Ruta que entrega los datos al catálogo
app.get('/api/videojuegos/data', (req, res) => {
    dbJuegos.find({}, (err, listaJuegos) => {
        if (err) return res.status(500).json({ error: "Error" });
        res.json({ origen: "Base de Datos Local", datos: listaJuegos });
    });
});

// SEED: Insertar los juegos iniciales a 40 mil pesos
app.post('/api/videojuegos/seed', (req, res) => {
    dbJuegos.remove({}, { multi: true }, () => {
        const tresJuegos = [
            { titulo: "The Legend of Zelda: Breath of the Wild", precio: 40000, categoria: "Aventura / RPG", stock: 12 },
            { titulo: "Elden Ring", precio: 40000, categoria: "Accion / RPG", stock: 7 },
            { titulo: "Cyberpunk 2077", precio: 40000, categoria: "Ciencia Ficcion", stock: 20 }
        ];
        dbJuegos.insert(tresJuegos, (err, juegosCreados) => {
            res.status(201).json({ mensaje: "Juegos creados con exito!" });
        });
    });
});

// --- AUTENTICACIÓN ---
app.post('/api/auth/registrar', async (req, res) => {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) return res.status(400).json({ error: "Faltan campos" });
    
    dbUsuarios.findOne({ email }, async (err, existe) => {
        if (existe) return res.status(400).json({ error: "El correo ya existe" });
        
        const salt = await bcrypt.genSalt(10);
        const passwordEncriptada = await bcrypt.hash(password, salt);
        const nuevoUsuario = { nombre, email, password: passwordEncriptada, rol: 'usuario' };
        
        dbUsuarios.insert(nuevoUsuario, () => {
            res.status(201).json({ mensaje: "Registrado con exito" });
        });
    });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    dbUsuarios.findOne({ email }, async (err, usuario) => {
        if (!usuario) return res.status(400).json({ error: "Credenciales invalidas" });
        
        const correcta = await bcrypt.compare(password, usuario.password);
        if (!correcta) return res.status(400).json({ error: "Credenciales invalidas" });
        
        const token = jwt.sign({ id: usuario._id, email: usuario.email, rol: usuario.rol }, JWT_SECRET, { expiresIn: '2h' });
        res.status(200).json({ token: "Bearer " + token });
    });
});

app.listen(3000, () => console.log("🚀 Servidor corriendo de forma estable en el puerto 3000"));
