#!/bin/sh

set -e

echo "Esperando a que MySQL esté disponible..."

until npx knex migrate:latest; do
    echo "MySQL todavía no está disponible. Reintentando en 5 segundos..."
    sleep 5
done

echo "Migraciones ejecutadas correctamente."

npx knex seed:run

echo "Semillas ejecutadas correctamente."

echo "Iniciando API..."

exec node index.js
