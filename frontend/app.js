const API_URL = "http://192.168.10.65:3000/api/pais";

// Elementos principales
const tablaPaises = document.getElementById("tablaPaises");
const mensaje = document.getElementById("mensaje");
const contadorPaises = document.getElementById("contadorPaises");
const btnCargar = document.getElementById("btnCargar");
const btnNuevo = document.getElementById("btnNuevo");

// Modal de registro y edición
const modalPais = document.getElementById("modalPais");
const formulario = document.getElementById("formPais");
const tituloModal = document.getElementById("tituloModal");
const subtituloModal = document.getElementById("subtituloModal");
const inputNombre = document.getElementById("nombre");
const inputCodigo = document.getElementById("codigo");
const inputEstado = document.getElementById("estado");
const inputImagen = document.getElementById("imagen");
const errorModal = document.getElementById("errorModal");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const btnCerrarModal = document.getElementById("btnCerrarModal");

// Vista previa de imagen
const contenedorVistaPrevia = document.getElementById("contenedorVistaPrevia");
const vistaPrevia = document.getElementById("vistaPrevia");
const textoVistaPrevia = document.getElementById("textoVistaPrevia");
const btnQuitarImagen = document.getElementById("btnQuitarImagen");

// Modal de eliminación
const modalEliminar = document.getElementById("modalEliminar");
const textoEliminar = document.getElementById("textoEliminar");
const errorEliminar = document.getElementById("errorEliminar");
const btnCancelarEliminar = document.getElementById("btnCancelarEliminar");
const btnConfirmarEliminar = document.getElementById("btnConfirmarEliminar");

// Notificaciones
const notificacion = document.getElementById("notificacion");
const iconoNotificacion = document.getElementById("iconoNotificacion");
const textoNotificacion = document.getElementById("textoNotificacion");

// Configuración
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANO_MAXIMO = 5 * 1024 * 1024;

let modoFormulario = "crear";
let paisEnEdicion = null;
let paisPorEliminar = null;
let imagenOriginal = null;
let urlTemporal = null;
let temporizadorNotificacion = null;

// ========================================
// NOTIFICACIONES PERSONALIZADAS
// ========================================

function mostrarNotificacion(texto, tipo = "exito") {
    clearTimeout(temporizadorNotificacion);

    textoNotificacion.textContent = texto;
    notificacion.className = `notificacion visible ${tipo}`;

    iconoNotificacion.textContent = tipo === "exito" ? "♡" : "⚠";

    temporizadorNotificacion = setTimeout(() => {
        notificacion.classList.remove("visible");
    }, 3500);
}

// ========================================
// RESPUESTAS DE LA API
// ========================================

async function leerRespuesta(respuesta) {
    const texto = await respuesta.text();

    if (!texto) return {};

    try {
        return JSON.parse(texto);
    } catch {
        throw new Error("El servidor devolvió una respuesta no válida.");
    }
}

function obtenerError(resultado) {
    if (resultado.errores && resultado.errores.length > 0) {
        return resultado.errores.join("\n");
    }

    return resultado.mensaje || "Ocurrió un error al procesar la solicitud.";
}

// ========================================
// CARGAR PAÍSES
// ========================================

async function cargarPaises() {
    btnCargar.disabled = true;
    mensaje.textContent = "Cargando países...";
    contadorPaises.textContent = "Consultando información...";

    try {
        const respuesta = await fetch(API_URL);

        const resultado = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(obtenerError(resultado));
        }

        tablaPaises.innerHTML = "";

        resultado.forEach(pais => {
            const fila = document.createElement("tr");

            // ID
            const celdaId = document.createElement("td");
            celdaId.textContent = pais.id;

            // Nombre
            const celdaNombre = document.createElement("td");
            celdaNombre.textContent = pais.nombre;

            // Imagen
            const celdaImagen = document.createElement("td");

            if (pais.imagen_url) {
                const imagen = document.createElement("img");

                imagen.src = pais.imagen_url;
                imagen.alt = `Imagen de ${pais.nombre}`;
                imagen.className = "imagen-pais";

                celdaImagen.appendChild(imagen);
            } else {
                const sinImagen = document.createElement("span");
                sinImagen.textContent = "Sin imagen";
                sinImagen.className = "sin-imagen";

                celdaImagen.appendChild(sinImagen);
            }

            // Código
            const celdaCodigo = document.createElement("td");
            celdaCodigo.textContent = pais.codigo;

            // Estado
            const celdaEstado = document.createElement("td");
            const etiquetaEstado = document.createElement("span");

            const estaActivo =
                pais.estado === true ||
                pais.estado === 1 ||
                pais.estado === "1";

            etiquetaEstado.textContent = estaActivo ? "Activo" : "Inactivo";
            etiquetaEstado.className = estaActivo
                ? "estado estado-activo"
                : "estado estado-inactivo";

            celdaEstado.appendChild(etiquetaEstado);

            // Acciones
            const celdaAcciones = document.createElement("td");
            const contenedorAcciones = document.createElement("div");

            contenedorAcciones.className = "acciones-tabla";

            const botonEditar = document.createElement("button");
            botonEditar.type = "button";
            botonEditar.textContent = "✎ Editar";
            botonEditar.className = "btn-editar";

            botonEditar.addEventListener("click", () => {
                abrirModalEditar(pais);
            });

            const botonEliminar = document.createElement("button");
            botonEliminar.type = "button";
            botonEliminar.textContent = "✕ Eliminar";
            botonEliminar.className = "btn-eliminar-tabla";

            botonEliminar.addEventListener("click", () => {
                abrirModalEliminar(pais);
            });

            contenedorAcciones.append(botonEditar, botonEliminar);
            celdaAcciones.appendChild(contenedorAcciones);

            fila.append(
                celdaId,
                celdaNombre,
                celdaImagen,
                celdaCodigo,
                celdaEstado,
                celdaAcciones
            );

            tablaPaises.appendChild(fila);
        });

        contadorPaises.textContent =
            `${resultado.length} ${resultado.length === 1 ? "país registrado" : "países registrados"}`;

        mensaje.textContent = "♡ Información actualizada correctamente.";

    } catch (error) {
        tablaPaises.innerHTML = "";

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 6;
        celda.className = "tabla-vacia";
        celda.textContent = "No se pudo obtener la información. Verifica que el backend esté disponible.";

        fila.appendChild(celda);
        tablaPaises.appendChild(fila);

        contadorPaises.textContent = "No se pudo consultar la API.";
        mensaje.textContent = "Error de conexión: " + error.message;

    } finally {
        btnCargar.disabled = false;
    }
}

// ========================================
// VALIDACIÓN DE IMÁGENES
// ========================================

function validarImagen(archivo) {
    if (!archivo) return null;

    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
        return "Solo se permiten imágenes JPG, PNG o WebP.";
    }

    if (archivo.size > TAMANO_MAXIMO) {
        return "La imagen no puede superar los 5 MB.";
    }

    return null;
}

function limpiarUrlTemporal() {
    if (urlTemporal) {
        URL.revokeObjectURL(urlTemporal);
        urlTemporal = null;
    }
}

function mostrarVistaPrevia(archivo) {
    limpiarUrlTemporal();

    urlTemporal = URL.createObjectURL(archivo);

    vistaPrevia.src = urlTemporal;
    textoVistaPrevia.textContent = archivo.name;

    contenedorVistaPrevia.hidden = false;
}

function mostrarImagenOriginal() {
    limpiarUrlTemporal();

    if (imagenOriginal) {
        vistaPrevia.src = imagenOriginal;
        textoVistaPrevia.textContent = "Imagen actual del país";
        contenedorVistaPrevia.hidden = false;
    } else {
        contenedorVistaPrevia.hidden = true;
        vistaPrevia.removeAttribute("src");
        textoVistaPrevia.textContent = "";
    }
}

inputImagen.addEventListener("change", () => {
    errorModal.textContent = "";

    const archivo = inputImagen.files[0];

    if (!archivo) {
        mostrarImagenOriginal();
        return;
    }

    const error = validarImagen(archivo);

    if (error) {
        inputImagen.value = "";
        mostrarImagenOriginal();
        errorModal.textContent = error;
        return;
    }

    mostrarVistaPrevia(archivo);
});

// Quitar la imagen seleccionada y conservar la imagen original si existe.
btnQuitarImagen.addEventListener("click", () => {
    inputImagen.value = "";
    mostrarImagenOriginal();
    errorModal.textContent = "";
});

// ========================================
// ABRIR Y CERRAR MODAL DE PAÍS
// ========================================

function abrirModalCrear() {
    modoFormulario = "crear";
    paisEnEdicion = null;
    imagenOriginal = null;

    formulario.reset();
    limpiarUrlTemporal();

    tituloModal.textContent = "Registrar país";
    subtituloModal.textContent = "Completa la información del nuevo país.";
    btnGuardar.textContent = "Guardar país";

    inputEstado.value = "true";

    errorModal.textContent = "";
    contenedorVistaPrevia.hidden = true;
    vistaPrevia.removeAttribute("src");

    modalPais.hidden = false;
    inputNombre.focus();
}

function abrirModalEditar(pais) {
    modoFormulario = "editar";
    paisEnEdicion = pais;
    imagenOriginal = pais.imagen_url || null;

    formulario.reset();
    limpiarUrlTemporal();

    tituloModal.textContent = "Editar país";
    subtituloModal.textContent = "Modifica la información de este país.";
    btnGuardar.textContent = "Guardar cambios";

    inputNombre.value = pais.nombre;
    inputCodigo.value = pais.codigo;

    const estaActivo =
        pais.estado === true ||
        pais.estado === 1 ||
        pais.estado === "1";

    inputEstado.value = String(estaActivo);

    inputImagen.value = "";
    errorModal.textContent = "";

    mostrarImagenOriginal();

    modalPais.hidden = false;
    inputNombre.focus();
}

function cerrarModalPais() {
    modalPais.hidden = true;

    formulario.reset();
    limpiarUrlTemporal();

    paisEnEdicion = null;
    imagenOriginal = null;
    errorModal.textContent = "";

    contenedorVistaPrevia.hidden = true;
    vistaPrevia.removeAttribute("src");
}

btnNuevo.addEventListener("click", abrirModalCrear);
btnCancelar.addEventListener("click", cerrarModalPais);
btnCerrarModal.addEventListener("click", cerrarModalPais);

// Cerrar al hacer clic fuera de la ventana.
modalPais.addEventListener("click", evento => {
    if (evento.target === modalPais) {
        cerrarModalPais();
    }
});

// ========================================
// REGISTRAR Y EDITAR PAÍSES
// ========================================

formulario.addEventListener("submit", async evento => {
    evento.preventDefault();

    errorModal.textContent = "";

    const nombre = inputNombre.value.trim();
    const codigo = inputCodigo.value.trim().toUpperCase();
    const estado = inputEstado.value;
    const imagen = inputImagen.files[0];

    if (!nombre || !codigo) {
        errorModal.textContent = "Completa todos los campos obligatorios.";
        return;
    }

    const errorImagen = validarImagen(imagen);

    if (errorImagen) {
        errorModal.textContent = errorImagen;
        return;
    }

    const datos = new FormData();

    datos.append("nombre", nombre);
    datos.append("codigo", codigo);
    datos.append("estado", estado);

    if (imagen) {
        datos.append("imagen", imagen);
    }

    const esEdicion = modoFormulario === "editar";

    const url = esEdicion
        ? `${API_URL}/${paisEnEdicion.id}`
        : API_URL;

    const metodo = esEdicion ? "PUT" : "POST";

    try {
        btnGuardar.disabled = true;
        btnGuardar.textContent = esEdicion
            ? "Guardando cambios..."
            : "Registrando...";

        const respuesta = await fetch(url, {
            method: metodo,
            body: datos
        });

        const resultado = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(obtenerError(resultado));
        }

        cerrarModalPais();

        mostrarNotificacion(
            esEdicion
                ? "¡País actualizado correctamente! ♡"
                : "¡País registrado correctamente! ♡"
        );

        await cargarPaises();

    } catch (error) {
        errorModal.textContent = error.message;

    } finally {
        btnGuardar.disabled = false;

        btnGuardar.textContent =
            modoFormulario === "editar"
                ? "Guardar cambios"
                : "Guardar país";
    }
});

// ========================================
// MODAL DE CONFIRMACIÓN PARA ELIMINAR
// ========================================

function abrirModalEliminar(pais) {
    paisPorEliminar = pais;

    textoEliminar.textContent =
        `¿Estás segura de que deseas eliminar "${pais.nombre}"? Esta acción no se puede deshacer.`;

    errorEliminar.textContent = "";
    btnConfirmarEliminar.disabled = false;
    btnConfirmarEliminar.textContent = "Sí, eliminar";

    modalEliminar.hidden = false;
}

function cerrarModalEliminar() {
    modalEliminar.hidden = true;
    paisPorEliminar = null;
    errorEliminar.textContent = "";
}

btnCancelarEliminar.addEventListener("click", cerrarModalEliminar);

modalEliminar.addEventListener("click", evento => {
    if (evento.target === modalEliminar) {
        cerrarModalEliminar();
    }
});

// ========================================
// ELIMINAR PAÍS
// ========================================

btnConfirmarEliminar.addEventListener("click", async () => {
    if (!paisPorEliminar) return;

    const id = paisPorEliminar.id;

    try {
        btnConfirmarEliminar.disabled = true;
        btnConfirmarEliminar.textContent = "Eliminando...";

        const respuesta = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const resultado = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(obtenerError(resultado));
        }

        cerrarModalEliminar();

        mostrarNotificacion("¡País eliminado correctamente! ♡");

        await cargarPaises();

    } catch (error) {
        errorEliminar.textContent = error.message;

    } finally {
        btnConfirmarEliminar.disabled = false;
        btnConfirmarEliminar.textContent = "Sí, eliminar";
    }
});

// ========================================
// TECLA ESCAPE PARA CERRAR MODALES
// ========================================

document.addEventListener("keydown", evento => {
    if (evento.key === "Escape") {
        if (!modalEliminar.hidden) {
            cerrarModalEliminar();
        } else if (!modalPais.hidden) {
            cerrarModalPais();
        }
    }
});

// ========================================
// ACTUALIZAR LISTA
// ========================================

btnCargar.addEventListener("click", cargarPaises);

// Cargar países al iniciar la página.
cargarPaises();