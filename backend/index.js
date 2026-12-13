const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const db = require("./src/config/db");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Ruta principal
app.get("/api", (req, res) => {
  res.json({
    mensaje: "API de gestion de paises funcionando",
    estado: "activo"
  });
});

// Estado de salud de la API y la base de datos
app.get("/api/salud", async (req, res) => {
  try {
    await db.raw("SELECT 1");

    res.status(200).json({
      api: "activa",
      baseDatos: "conectada"
    });
  } catch (error) {
    res.status(503).json({
      api: "activa",
      baseDatos: "no disponible",
      mensaje: "No se puede conectar con la base de datos"
    });
  }
});

// Rutas de países
const paisRoutes = require("./src/routes/pais.routes");
app.use("/api/pais", paisRoutes);

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    mensaje: "Error interno del servidor"
  });
});

// Iniciar servidor
app.listen(PORT, "0.0.0.0", () => {
  console.log(`API escuchando en el puerto ${PORT}`);
});
