const express = require("express");
const multer = require("multer");
const router = express.Router();

const PaisController = require("../controllers/pais.controller");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new Error("Solo se permiten imágenes"));
    }
  }
});

// Consultar todos los países
router.get("/", PaisController.obtenerTodos);

// Consultar un país por ID
router.get("/:id", PaisController.obtenerPorId);

// Registrar país con imagen opcional
router.post("/", upload.single("imagen"), PaisController.crear);

// Actualizar país con imagen opcional
router.put("/:id", upload.single("imagen"), PaisController.actualizar);

// Eliminar país
router.delete("/:id", PaisController.eliminar);

module.exports = router;
