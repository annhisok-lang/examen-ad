# Aplicación distribuida: Docker, API REST y Asterisk

Proyecto práctico de Aplicaciones Distribuidas.

**Repositorio:** https://github.com/annhisok-lang/evaluacion

## 1. Arquitectura

La aplicación está distribuida en los siguientes componentes:

| Componente | Ubicación | Función |
|---|---|---|
| Frontend | Windows | Interfaz para gestionar países |
| Backend | Contenedor Docker | API REST con Node.js y Express |
| MySQL 8 | Contenedor Docker | Almacenamiento de información |
| Asterisk | Contenedor Docker | Central telefónica IP |
| MicroSIP | Windows | Extensión SIP 1001 |
| Linphone | Android | Extensión SIP 2001 |

**Direcciones de red utilizadas en las pruebas:**

- Máquina virtual Ubuntu: `192.168.10.65`
- Equipo Windows: `192.168.10.92`
- Celular: `192.168.10.52`
- Red interna Docker: `172.18.0.0/16`

El frontend se comunica con el backend mediante HTTP. MySQL permanece dentro de la red privada de Docker y solamente el backend accede a él.

### Puertos

| Puerto | Protocolo | Propósito |
|---|---|---|
| 3000 | TCP | API REST |
| 5060 | UDP | Señalización SIP |
| 10000–10099 | UDP | Audio RTP |
| 3306 | TCP | MySQL, acceso interno |

## 2. Requisitos previos

- Ubuntu con Docker Engine y Docker Compose.
- Node.js y npm en Windows.
- MicroSIP instalado en Windows.
- Linphone instalado en Android.
- Ambos dispositivos conectados a la misma red local.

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
- `DB_PASSWORD`
- `DB_NAME=pedidosr`
- `MYSQL_ROOT_PASSWORD`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`

No publicar el archivo `.env` ni compartir sus credenciales.

### Configuración de Asterisk

En `asterisk/pjsip.conf`, sustituir los valores de ejemplo:

```ini
password=CAMBIAR_CLAVE_1001
password=CAMBIAR_CLAVE_2001
```

por las contraseñas elegidas para cada extensión. Deben coincidir con las configuradas en MicroSIP y Linphone.

Verificar también que los parámetros NAT utilicen la IP actual de Ubuntu y la red interna Docker correspondiente.

## 4. Desplegar los contenedores

Desde la raíz del proyecto:

```bash
docker compose up -d --build
```

Comprobar el estado:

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

**Explicación:** Docker Compose construye y ejecuta los tres servicios. MySQL dispone de un healthcheck y el backend espera a que la base de datos esté saludable. El script de inicio del backend también reintenta las migraciones si la conexión todavía no está disponible.

## 5. Comprobar la API REST

Desde Ubuntu o desde el navegador de Windows:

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
curl http://192.168.10.65:3000/api/pais/1
```

### Comprobar el estado de la conexión

```bash
curl -i http://192.168.10.65:3000/api/salud
```

### Crear un país

```bash
curl -i -X POST http://192.168.10.65:3000/api/pais \
-H "Content-Type: application/json" \
-d '{"nombre":"País de prueba","codigo":"TST","estado":true}'
```

La API debe validar los datos y responder con el país creado.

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

La API dispone de los métodos GET, POST, PUT y DELETE para gestionar los países.

## 6. Ejecutar el frontend en Windows

El frontend se ejecuta directamente en el equipo anfitrión, fuera de Docker.

Abrir PowerShell en la carpeta `frontend`:

```powershell
cd ruta\al\proyecto\evaluacion\frontend
```

Instalar dependencias:

```powershell
npm install
```

Consultar los scripts disponibles:

```powershell
npm run
```

Iniciar el servidor de desarrollo si el proyecto tiene configurado el script `dev`:

```powershell
npm run dev
```

Abrir en el navegador la dirección local que indique Vite.

La dirección de la API utilizada por el frontend es:

```text
http://192.168.10.65:3000
```

La interfaz permite consultar, crear, editar y eliminar países, además de mostrar errores de validación y avisos cuando el backend no está disponible.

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

El backend continúa ejecutándose aunque la base de datos esté detenida.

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
| Servidor | 192.168.10.65 |
| Puerto | 5060 |
| Transporte | UDP |
| Contraseña | La configurada en PJSIP |

### Configuración de Linphone (Android)

| Parámetro | Valor |
|---|---|
| Usuario | 2001 |
| Servidor | 192.168.10.65 |
| Puerto | 5060 |
| Transporte | UDP |
| Contraseña | La configurada en PJSIP |

Ambos clientes deben registrarse contra el mismo servidor Asterisk.

### Prueba de llamadas

- Desde MicroSIP marcar `2001` para llamar al celular.
- Desde Linphone marcar `1001` para llamar al equipo Windows.
- Comprobar que el audio funcione en ambos sentidos.

La señalización se realiza mediante SIP en el puerto 5060/UDP y el audio mediante RTP en el rango 10000–10099/UDP.

La configuración NAT permite anunciar la IP de Ubuntu en lugar de la dirección privada del contenedor.

## 10. Comandos rápidos para la defensa

| Acción | Comando |
|---|---|
| Levantar todo | `docker compose up -d --build` |
| Ver contenedores | `docker compose ps` |
| Ver todos los logs | `docker compose logs -f` |
| Logs del backend | `docker compose logs -f backend` |
| Logs de Asterisk | `docker compose logs -f asterisk` |
| Detener MySQL | `docker compose stop db` |
| Recuperar MySQL | `docker compose start db` |
| Reiniciar backend | `docker compose restart backend` |
| Reiniciar Asterisk | `docker compose restart asterisk` |
| Detener servicios | `docker compose down` |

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

**¿Qué ocurre si Asterisk se reinicia durante una llamada?**

La llamada activa se interrumpe porque Asterisk gestiona la sesión. Los clientes deben registrarse nuevamente y establecer otra llamada.

**¿Cómo se podrían ejecutar tres réplicas del backend?**

Se necesitaría un balanceador, mantener las instancias sin estado, compartir la base de datos y ejecutar migraciones como una tarea única antes del escalado.

---

## 12. Orden recomendado para la demostración

1. Mostrar el repositorio y la estructura de carpetas.
2. Ejecutar `docker compose up -d --build`.
3. Mostrar los tres servicios con `docker compose ps`.
4. Consultar `GET /api` y `GET /api/pais`.
5. Abrir el frontend y demostrar el CRUD.
6. Enviar datos inválidos y mostrar el error de Joi.
7. Detener MySQL y mostrar el HTTP 503.
8. Iniciar MySQL y mostrar la recuperación HTTP 200.
9. Reiniciar los contenedores con `docker compose down` y `docker compose up -d --build`, comprobando que los datos persisten.
10. Mostrar los endpoints PJSIP y los contactos registrados.
11. Realizar una llamada de MicroSIP a Linphone y otra en sentido contrario, comprobando el audio bidireccional.

**Resultado:** una aplicación distribuida con presentación desacoplada, API REST, almacenamiento persistente y telefonía IP gestionada mediante Asterisk en contenedores.
