const Joi = require("joi");
const crypto = require("node:crypto");
const Pais = require("../models/pais.model");
const supabase = require("../config/supabase");

const BUCKET = "country-images";

const esquemaPais = Joi.object({
  nombre: Joi.string().trim().min(2).max(100).required()
    .messages({
      "string.empty": "El nombre del país es obligatorio",
      "string.min": "El nombre debe tener al menos 2 caracteres",
      "any.required": "El nombre del país es obligatorio"
    }),

  codigo: Joi.string().trim().min(2).max(10).required()
    .messages({
      "string.empty": "El código es obligatorio",
      "string.min": "El código es obligatorio",
      "any.required": "El código es obligatorio"
    }),

  estado: Joi.boolean().default(true)
});

const responderErrorBD = (res, error) => {
  console.error("Error de base de datos:", error.message);

  return res.status(503).json({
    mensaje: "La base de datos no está disponible"
  });
};

// Subir imagen a Supabase Storage
const subirImagen = async (archivo) => {
  if (!archivo) return null;

  const tiposPermitidos = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = tiposPermitidos[archivo.mimetype];

  if (!extension) {
    throw new Error("Solo se permiten imágenes JPG, PNG o WebP");
  }

  const nombreArchivo =
    `paises/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(nombreArchivo, archivo.buffer, {
      contentType: archivo.mimetype,
      upsert: false
    });

  if (error) {
    console.error("Error al subir imagen:", error.message);
    throw new Error("SUPABASE_UPLOAD: " + error.message);
  }

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(nombreArchivo);

  return data.publicUrl;
};

// GET /api/pais
exports.obtenerTodos = async (req, res) => {
  try {
    const paises = await Pais.obtenerTodos();
    res.json(paises);
  } catch (error) {
    responderErrorBD(res, error);
  }
};

// GET /api/pais/:id
exports.obtenerPorId = async (req, res) => {
  try {
    const pais = await Pais.obtenerPorId(req.params.id);

    if (!pais) {
      return res.status(404).json({
        mensaje: "País no encontrado"
      });
    }

    res.json(pais);
  } catch (error) {
    responderErrorBD(res, error);
  }
};

// POST /api/pais
exports.crear = async (req, res) => {
  const { error, value } = esquemaPais.validate(req.body, {
    abortEarly: false
  });

  if (error) {
    return res.status(400).json({
      mensaje: "Datos inválidos",
      errores: error.details.map((detalle) => detalle.message)
    });
  }

  try {
    const existente = await Pais.codigoExiste(value.codigo);

    if (existente) {
      return res.status(400).json({
        mensaje: "El código del país ya existe"
      });
    }

    const imagenUrl = await subirImagen(req.file);

    const nuevoPais = await Pais.crear({
      ...value,
      imagen_url: imagenUrl
    });

    res.status(201).json(nuevoPais);

  } catch (error) {
    if (error.message.startsWith("SUPABASE_UPLOAD:")) {
      return res.status(502).json({
        mensaje: error.message
      });
    }

    responderErrorBD(res, error);
  }
};

// PUT /api/pais/:id
exports.actualizar = async (req, res) => {
  const { error, value } = esquemaPais.validate(req.body, {
    abortEarly: false
  });

  if (error) {
    return res.status(400).json({
      mensaje: "Datos inválidos",
      errores: error.details.map((detalle) => detalle.message)
    });
  }

  try {
    const pais = await Pais.obtenerPorId(req.params.id);

    if (!pais) {
      return res.status(404).json({
        mensaje: "País no encontrado"
      });
    }

    const existente = await Pais.codigoExiste(
      value.codigo,
      req.params.id
    );

    if (existente) {
      return res.status(400).json({
        mensaje: "El código ya pertenece a otro país"
      });
    }

    const datosActualizar = { ...value };

    if (req.file) {
      datosActualizar.imagen_url = await subirImagen(req.file);
    }

    const actualizado = await Pais.actualizar(
      req.params.id,
      datosActualizar
    );

    res.json(actualizado);

  } catch (error) {
    if (error.message.startsWith("SUPABASE_UPLOAD:")) {
      return res.status(502).json({
        mensaje: error.message
      });
    }

    responderErrorBD(res, error);
  }
};

// DELETE /api/pais/:id
exports.eliminar = async (req, res) => {
  try {
    const eliminado = await Pais.eliminar(req.params.id);

    if (!eliminado) {
      return res.status(404).json({
        mensaje: "País no encontrado"
      });
    }

    res.json({
      mensaje: "País eliminado correctamente"
    });
  } catch (error) {
    responderErrorBD(res, error);
  }
};
