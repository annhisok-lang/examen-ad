# Base de datos

El esquema de la base `pedidosr` no se define en esta carpeta, sino mediante
las migraciones de Knex del backend, como exige el enunciado:

- `backend/migrations/001_create_pais.js`: crea la tabla `pais`.
- `backend/migrations/002_add_imagen_url.js`: agrega la columna `imagen_url`.
- `backend/seeds/001_paises.js`: carga 10 países de ejemplo.

Las migraciones y los seeds se ejecutan automáticamente al iniciar el
contenedor `backend` (`backend/start.sh`), después de que el servicio `db`
esté saludable.

No se incluye un script SQL adicional para evitar dos fuentes distintas
del mismo esquema.
