# Aplicación distribuida: Docker, API REST y Asterisk

Proyecto práctico de Aplicaciones Distribuidas.

**Repositorio:** https://github.com/annhisok-lang/evaluacion

## 1. Arquitectura

La aplicación está distribuida en los siguientes componentes:

| Componente | Ubicación | Función |
|---|---|---|
| Frontend | Windows (host) | Interfaz para gestionar países |
| Backend | Contenedor Docker | API REST con Node.js, Express, Knex, Objection y Joi |
| MySQL 8 | Contenedor Docker | Almacenamiento de información |
| Asterisk | Contenedor Docker | Central telefónica IP |
| MicroSIP | Windows (host) | Extensión SIP 1001 |
| Linphone | Android | Extensión SIP 2001 |

**Direcciones de red utilizadas en las pruebas:**

- Máquina virtual Ubuntu: `192.168.10.65`
- Equipo Windows: `192.168.10.92`
- Celular: `192.168.10.52`
- Red interna Docker (`red_examen`): `172.18.0.0/16`, fijada en `compose.yaml`

El frontend se comunica con el backend mediante HTTP. MySQL permanece dentro de la red privada de Docker y solamente el backend accede a él.

### Puertos

| Puerto | Protocolo | Publicado al host | Propósito |
|---|---|---|---|
| 3000 | TCP | Sí | API REST |
| 5060 | UDP | Sí | Señalización SIP |
| 10000–10099 | UDP | Sí | Audio RTP |
| 3306 | TCP | **No** | MySQL, solo accesible desde la red interna de Docker |

### Estructura del repositorio

```text
evaluacion/
├── compose.yaml        # Servicios db, backend y asterisk
├── .env.example        # Plantilla de variables de entorno
├── README.md
├── backend/            # API Node.js, Dockerfile, migraciones y seeds
├── db/                 # Explica dónde se define el esquema (migraciones Knex)
├── asterisk/           # Dockerfile, pjsip.conf, extensions.conf, rtp.conf
└── frontend/           # Vista que se ejecuta en el host
```

El esquema de la base de datos se crea automáticamente con las migraciones de Knex (`backend/migrations`) al iniciar el backend. La carpeta `db/` documenta esta decisión.

## 2. Requisitos previos

- Ubuntu con Docker Engine y Docker Compose.
- Node.js instalado en Windows (solo para servir el frontend con `npx serve`), o VS Code con la extensión Live Server.
- MicroSIP instalado en Windows.
- Linphone instalado en Android.
- Windows, Ubuntu y el celular conectados a la misma red local.
- Firewall que permita 3000/TCP, 5060/UDP y 10000–10099/UDP.

## 3. Preparar el proyecto

Clonar el repositorio:

```bash
git clone https://github.com/annhisok-lang/evaluacion.git
cd evaluacion
```

Crear el archivo de variables de entorno:

```bash
cp .env.example .env
nano .env
```

Completar las credenciales de MySQL y las variables de Supabase utilizadas para almacenar imágenes:

- `DB_HOST=db`
- `DB_USER`
- `DB_PASSWORD` (no puede quedar vacía)
- `DB_NAME=pedidosr`
- `MYSQL_ROOT_PASSWORD`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`

No publicar el archivo `.env` ni compartir sus credenciales. El archivo `.env` está incluido en `.gitignore`.

### Configuración de Asterisk

En `asterisk/pjsip.conf`, sustituir los valores de ejemplo:

```ini
password=CAMBIAR_CLAVE_1001
password=CAMBIAR_CLAVE_2001
```

por las contraseñas elegidas para cada extensión. Deben coincidir con las configuradas en MicroSIP y Linphone.

Verificar también que los parámetros NAT del transporte usen la IP actual de Ubuntu y la red interna de Docker:

```ini
external_signaling_address=192.168.10.65
external_media_address=192.168.10.65
local_net=172.18.0.0/16
```

Para consultar la IP de Ubuntu:

```bash
ip a
```

La subred de la red interna está fijada en `compose.yaml` (`172.18.0.0/16`) para que `local_net` de Asterisk tenga una referencia estable. Si al levantar los contenedores Docker indica que la subred se superpone con otra red (`Pool overlaps with other one on this address space`), elegir otra subred libre (por ejemplo, `172.28.0.0/16`) y cambiarla en **ambos** lugares:

- `compose.yaml` → `networks.red_examen.ipam.config.subnet`
- `asterisk/pjsip.conf` → `local_net`

Después reconstruir con `docker compose down` y `docker compose up -d --build`.

## 4. Desplegar los contenedores

Desde la raíz del proyecto:

```bash
docker compose up -d --build
```

Comprobar el estado (los tres servicios deben aparecer en ejecución y `db` como `healthy`):

```bash
docker compose ps
```

Consultar los registros:

```bash
docker compose logs --tail=100
```

Consultar los registros de cada servicio:

```bash
docker compose logs -f db
docker compose logs -f backend
docker compose logs -f asterisk
```

Para salir de los registros, utilizar `Ctrl + C`.

**Explicación:** Docker Compose construye y ejecuta los tres servicios. MySQL dispone de un healthcheck y el backend espera a que la base de datos esté saludable (`depends_on` con `condition: service_healthy`). Al iniciar, el script `start.sh` ejecuta las migraciones de Knex (con reintentos cada 5 segundos si la conexión todavía no está disponible), luego los seeds, y finalmente arranca la API con `node index.js`.

## 5. Comprobar la API REST

Desde Ubuntu o desde el navegador de Windows.

### Endpoints

| Método y ruta | Función |
|---|---|
| `GET /api` | Saludo |
| `GET /api/pais` | Lista los países |
| `GET /api/pais/:id` | Detalle de un país (404 si no existe) |
| `POST /api/pais` | Crea un país |
| `PUT /api/pais/:id` | Modifica un país |
| `DELETE /api/pais/:id` | Elimina un país |
| `GET /api/salud` | Estado del backend y de la conexión con MySQL |

### Saludo

```bash
curl http://192.168.10.65:3000/api
```

### Consultar todos los países

```bash
curl http://192.168.10.65:3000/api/pais
```

### Consultar un país específico

```bash
curl -i http://192.168.10.65:3000/api/pais/1
```

Si el ID no existe, la respuesta es HTTP 404.

### Comprobar el estado de la conexión

```bash
curl -i http://192.168.10.65:3000/api/salud
```

Con MySQL disponible responde HTTP 200; si MySQL está detenido responde HTTP 503.

### Crear un país

```bash
curl -i -X POST http://192.168.10.65:3000/api/pais \
-H "Content-Type: application/json" \
-d '{"nombre":"País de prueba","codigo":"TST","estado":true}'
```

La API valida los datos con Joi y responde HTTP 201 con el país creado.

### Probar validación Joi

Enviar datos incompletos:

```bash
curl -i -X POST http://192.168.10.65:3000/api/pais \
-H "Content-Type: application/json" \
-d '{"nombre":"","codigo":""}'
```

La respuesta esperada es HTTP 400 con el detalle de los errores de validación.

### Modificar un país

Sustituir `ID` por el identificador del registro creado:

```bash
curl -i -X PUT http://192.168.10.65:3000/api/pais/ID \
-H "Content-Type: application/json" \
-d '{"nombre":"País actualizado","codigo":"TST","estado":true}'
```

### Eliminar un país

```bash
curl -i -X DELETE http://192.168.10.65:3000/api/pais/ID
```

## 6. Ejecutar el frontend en Windows

El frontend se ejecuta directamente en el equipo anfitrión, fuera de Docker. Es una vista en HTML, CSS y JavaScript sin dependencias, por lo que no requiere `npm install`.

**Opción 1: npx serve**

Abrir PowerShell en la carpeta `frontend`:

```powershell
cd ruta\al\proyecto\evaluacion\frontend
npx serve .
```

Abrir en el navegador la dirección que indique la consola (por ejemplo, `http://localhost:3000` o el puerto que asigne si el 3000 está ocupado).

**Opción 2: Live Server**

Abrir la carpeta `frontend` en VS Code, hacer clic derecho en `index.html` y seleccionar **Open with Live Server**.

La dirección de la API utilizada por el frontend está definida al inicio de `frontend/app.js`:

```javascript
const API_URL = "http://192.168.10.65:3000/api/pais";
```

Si cambia la IP de Ubuntu, actualizar este valor.

La interfaz permite consultar, crear, editar y eliminar países (con confirmación), muestra los errores de validación que devuelve Joi y presenta un aviso cuando el backend responde con error o no está disponible.

Las imágenes se almacenan mediante Supabase Storage, en el bucket `country-images`.

## 7. Prueba de persistencia de MySQL

Consultar los registros antes de reiniciar:

```bash
curl http://192.168.10.65:3000/api/pais
```

Detener y eliminar los contenedores sin borrar el volumen:

```bash
docker compose down
```

Volver a iniciar:

```bash
docker compose up -d --build
```

Comprobar nuevamente:

```bash
docker compose ps
curl http://192.168.10.65:3000/api/pais
```

Los registros deben conservarse porque MySQL utiliza el volumen nombrado `datos_mysql`.

**Importante:** no utilizar `docker compose down -v`, porque esa opción elimina los volúmenes.

## 8. Prueba de fallos parciales

### Detener MySQL

```bash
docker compose stop db
```

Consultar la API:

```bash
curl -i http://192.168.10.65:3000/api/pais
```

La respuesta esperada es HTTP 503:

```json
{
  "mensaje": "La base de datos no está disponible"
}
```

El backend continúa ejecutándose aunque la base de datos esté detenida, y la vista muestra el aviso de error.

### Recuperar MySQL

```bash
docker compose start db
```

Comprobar nuevamente:

```bash
docker compose ps
curl -i http://192.168.10.65:3000/api/pais
```

La API debe volver a responder HTTP 200 sin necesidad de reiniciar manualmente el backend.

### Comprobar reintentos de conexión

```bash
docker compose logs -f backend
```

El script `start.sh` reintenta las migraciones hasta que MySQL esté disponible. Después ejecuta los seeds e inicia la API.

## 9. Comprobar Asterisk

Entrar en la consola de Asterisk:

```bash
docker compose exec asterisk asterisk -rvvv
```

Dentro de la consola ejecutar:

```text
pjsip show endpoints
```

Consultar los contactos registrados:

```text
pjsip show contacts
```

Consultar el transporte:

```text
pjsip show transports
```

Salir de la consola:

```text
exit
```

También se pueden consultar los registros del servicio:

```bash
docker compose logs -f asterisk
```

### Configuración de MicroSIP (Windows)

| Parámetro | Valor |
|---|---|
| Usuario | 1001 |
| Servidor / Dominio | 192.168.10.65 |
| Puerto | 5060 |
| Transporte | UDP |
| Contraseña | La configurada en `pjsip.conf` para 1001 |

### Configuración de Linphone (Android)

| Parámetro | Valor |
|---|---|
| Usuario | 2001 |
| Servidor / Dominio | 192.168.10.65 |
| Puerto | 5060 |
| Transporte | UDP |
| Contraseña | La configurada en `pjsip.conf` para 2001 |

Ambos clientes deben registrarse contra el mismo servidor Asterisk. Si la red bloquea el tráfico SIP, conectar el equipo al punto de acceso (hotspot) del celular.

### Prueba de llamadas

- Desde MicroSIP marcar `2001` para llamar al celular.
- Desde Linphone marcar `1001` para llamar al equipo Windows.
- Marcar `600` para la prueba de eco.
- Comprobar que el audio funcione en ambos sentidos.

La señalización se realiza mediante SIP en el puerto 5060/UDP y el audio mediante RTP en el rango 10000–10099/UDP.

La configuración NAT permite anunciar la IP de Ubuntu en lugar de la dirección privada del contenedor.

## 10. Comandos rápidos

| Acción | Comando |
|---|---|
| Levantar todo | `docker compose up -d --build` |
| Ver contenedores | `docker compose ps` |
| Ver todos los logs | `docker compose logs -f` |
| Logs del backend | `docker compose logs -f backend` |
| Logs de Asterisk | `docker compose logs -f asterisk` |
| Consola de Asterisk | `docker compose exec asterisk asterisk -rvvv` |
| Detener MySQL | `docker compose stop db` |
| Recuperar MySQL | `docker compose start db` |
| Reiniciar backend | `docker compose restart backend` |
| Reiniciar Asterisk | `docker compose restart asterisk` |
| Detener servicios | `docker compose down` |
| Servir el frontend | `npx serve .` (desde `frontend`) |

## 11. Conceptos clave para explicar

**¿Por qué se utiliza Docker Compose?**

Permite definir y ejecutar varios servicios relacionados desde un único archivo de configuración.

**¿Por qué MySQL no publica el puerto 3306?**

Porque solamente el backend necesita acceder a la base de datos. Así se mantiene aislada dentro de la red privada de Docker.

**¿Qué función cumple `DB_HOST=db`?**

Permite que Docker resuelva el nombre del servicio mediante su DNS interno, sin depender de una dirección IP fija del contenedor.

**¿Qué hace el healthcheck?**

Comprueba que MySQL esté disponible antes de permitir el inicio normal del backend.

**¿Qué ocurre si MySQL se detiene?**

Las consultas que necesitan la base de datos responden HTTP 503. Cuando MySQL vuelve, el backend recupera la conexión y vuelve a atender solicitudes.

**¿Qué garantiza la persistencia?**

El volumen nombrado conserva los datos aunque los contenedores sean eliminados y creados nuevamente.

**¿Cuál es la diferencia entre SIP y RTP?**

SIP gestiona el registro y el establecimiento y finalización de las llamadas. RTP transporta los paquetes de audio.

**¿Qué problema de NAT aparece con Asterisk en Docker?**

Asterisk podría anunciar en el SDP la IP privada del contenedor, que los softphones no pueden alcanzar. `external_signaling_address`, `external_media_address` y `local_net` hacen que anuncie la IP de Ubuntu y reconozca la red interna.

**¿Qué ocurre si Asterisk se reinicia durante una llamada?**

La llamada activa se interrumpe porque Asterisk gestiona la sesión. Los clientes deben registrarse nuevamente y establecer otra llamada.

**¿Cómo se podrían ejecutar tres réplicas del backend?**

Se necesitaría un balanceador, mantener las instancias sin estado, compartir la base de datos y ejecutar migraciones como una tarea única antes del escalado.

---

**Resultado:** una aplicación distribuida con presentación desacoplada, API REST, almacenamiento persistente y telefonía IP gestionada mediante Asterisk en contenedores.
