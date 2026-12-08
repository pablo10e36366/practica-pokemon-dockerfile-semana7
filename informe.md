# TAS7 — Dockerizar una aplicación de tarjetas con Dockerfile

**Proyecto:** PokéAtlas — Los primeros diez de Kanto  
**Estudiante:** Pablo Ortega  
**Institución:** Instituto Sudamericano  
**Carrera:** Desarrollo de Software · **Semestre:** 4  
**Asignatura:** Tendencias Tecnológicas · **Semana:** 7  
**Fecha de realización:** 7 de diciembre de 2026

**Enlace para entregar:** [Informe TAS7 en GitHub](https://github.com/pablo10e36366/practica-pokemon-dockerfile-semana7/blob/main/informe.md).  
**Repositorio:** [Código, configuración y evidencias](https://github.com/pablo10e36366/practica-pokemon-dockerfile-semana7).

## 1. Objetivo

Desarrollar una aplicación web con React que consulte la PokéAPI y muestre exactamente diez Pokémon en tarjetas. Cada tarjeta debe incluir nombre, imagen y descripción. La URL base se configura mediante un archivo `.env`; la aplicación se compila con un Dockerfile de varias etapas y se ejecuta localmente con Docker Compose.

Al terminar se verificó el funcionamiento en el navegador y se detuvo el entorno. Este informe reúne los archivos de configuración, los comandos utilizados, sus resultados y las capturas de la práctica.

## 2. Fundamentos y arquitectura

React organiza la interfaz en componentes. En este proyecto, `App` consulta los datos y controla los estados de carga, error y éxito; `PokemonCard` presenta cada Pokémon. Vite genera los archivos estáticos para publicar la aplicación.

Se utilizaron tres recursos de la PokéAPI: el listado de diez elementos, los detalles de cada Pokémon y la información de su especie. El recurso de especies contiene `flavor_text_entries`, del que se selecciona una descripción en español. Las imágenes provienen del campo de ilustraciones oficiales de la API. [Documentación de la PokéAPI](https://pokeapi.co/v2).

```mermaid
flowchart LR
    E[Archivo .env] --> C[Docker Compose]
    C -->|build.args| N[Etapa de construcción con Node.js]
    R[Código React y package-lock.json] --> N
    N -->|Archivos de dist| W[Etapa final con Nginx]
    B[Navegador en localhost:8097] -->|HTTP| W
    B -->|HTTPS: datos e imágenes| P[PokéAPI y repositorio de imágenes]
```

Nginx entrega HTML, CSS y JavaScript al navegador. Después, el navegador consulta la API externa. Por ello, la aplicación necesita conexión a Internet para obtener los datos y las imágenes.

## 3. Entorno utilizado

| Herramienta | Versión comprobada |
|---|---|
| Node.js del equipo | 22.17.0 |
| npm | 11.4.2 |
| React | 19.3.1 |
| Vite | 8.4.1 |
| Oxlint | 1.97.0 |
| Docker Engine | 29.4.1 |
| Docker Compose | 5.1.3 |
| Nginx de la imagen final | 1.30.8 |
| Navegador de validación | Google Chrome |

La práctica se ejecutó en Windows con Docker Desktop y contenedores Linux. La instalación de dependencias informó cero vulnerabilidades en ese momento; esto describe el resultado de esa revisión, no una garantía permanente.

![Versiones y dependencias del proyecto](evidencias/01-entorno-y-dependencias.png)

## 4. Inicialización del proyecto React

Se inició un proyecto nuevo con la plantilla React de Vite y se instalaron sus dependencias:

```powershell
npm create vite@latest . -- --template react --no-interactive
npm install
```

Se sustituyó la página de ejemplo por la colección PokéAtlas y se conservó `package-lock.json`, que registra las versiones instaladas. El comando `npm ci` permite reinstalar las dependencias a partir de ese archivo.

Los archivos principales son:

```text
practica_pokemon_docker_semana7/
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── public/pokeball.svg
├── .env                 # Configuración local, excluida de Git
├── .env.example
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── package.json
├── package-lock.json
├── tests/
├── evidencias/
├── verificacion.json
├── guion_audio.md
└── informe.md
```

## 5. Variables de entorno y exclusiones

### 5.1. Archivo local y archivo de ejemplo

El archivo `.env` utilizado contiene:

```dotenv
VITE_POKEAPI_BASE_URL=https://pokeapi.co/api/v2/
APP_PORT=8097
```

Se preparó [`.env.example`](.env.example) para que otra persona pueda crear su configuración:

```powershell
Copy-Item .env.example .env
```

El código accede a la dirección mediante `import.meta.env.VITE_POKEAPI_BASE_URL`. **Vite incorpora el valor durante la compilación**; cambiar `.env` después de construir la imagen exige volver a compilar. Las variables `VITE_*` son visibles en el JavaScript del navegador y no deben contener contraseñas. [Variables de entorno en Vite](https://vite.dev/guide/env-and-mode).

### 5.2. Archivos excluidos de la construcción

Se creó `.dockerignore`:

```text
node_modules
dist
.git
.local
.env
.env.*
evidencias
tests
*.md
*.log
.vscode
.DS_Store
```

Esto evita enviar dependencias locales, compilaciones anteriores, archivos de entorno y material de documentación al constructor. El `.gitignore` también excluye `.env`, `node_modules`, `dist` y los archivos privados de trabajo; permite publicar `.env.example`.

![Variables de entorno, ejemplo y archivo dockerignore](evidencias/02-variables-y-dockerignore.png)

## 6. Consulta de los diez Pokémon

La aplicación solicita `pokemon?limit=10&offset=0`. Luego consulta `pokemon/{nombre}/` y `pokemon-species/{id}/` para cada elemento: en la carga inicial se registraron **21 respuestas HTTP 200** de la API.

Las solicitudes se ejecutan de forma asíncrona. La colección solo se presenta cuando están completos los diez registros. Si falta un dato obligatorio o falla una consulta, se muestra un mensaje con la opción de reintentar. Las descripciones se obtienen de la API; no se escribieron manualmente en las tarjetas.

| Número | Pokémon | Información comprobada |
|---|---|---|
| 001 | Bulbasaur | Nombre, imagen y descripción en español |
| 002 | Ivysaur | Nombre, imagen y descripción en español |
| 003 | Venusaur | Nombre, imagen y descripción en español |
| 004 | Charmander | Nombre, imagen y descripción en español |
| 005 | Charmeleon | Nombre, imagen y descripción en español |
| 006 | Charizard | Nombre, imagen y descripción en español |
| 007 | Squirtle | Nombre, imagen y descripción en español |
| 008 | Wartortle | Nombre, imagen y descripción en español |
| 009 | Blastoise | Nombre, imagen y descripción en español |
| 010 | Caterpie | Nombre, imagen y descripción en español |

Se selecciona español como primer idioma y se contempla inglés si una especie no tiene traducción. **En esta ejecución las diez descripciones estuvieron en español.** Los saltos de línea del texto original se convierten en espacios para facilitar su lectura.

![Aplicación consultando los diez Pokémon reales](evidencias/08-aplicacion-diez-pokemon.png)

![Detalle de las diez tarjetas con sus imágenes y descripciones](evidencias/09-diez-tarjetas-detalle.png)

## 7. Dockerfile de dos etapas

El [Dockerfile](Dockerfile) utilizado es:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
ARG VITE_POKEAPI_BASE_URL
ENV VITE_POKEAPI_BASE_URL=${VITE_POKEAPI_BASE_URL}
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN test -n "$VITE_POKEAPI_BASE_URL" && npm run build

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
```

La etapa `build` instala las dependencias y ejecuta la compilación. La etapa `runtime` recibe únicamente el contenido de `dist` y lo sirve con Nginx. Así se separan las herramientas de construcción del servidor que ejecuta la aplicación. [Construcciones de varias etapas en Docker](https://docs.docker.com/build/building/multi-stage/).

| Instrucción | Función en esta práctica |
|---|---|
| `FROM … AS build` | Iniciar la etapa de compilación con Node.js |
| `WORKDIR /app` | Definir el directorio de trabajo |
| `COPY package.json package-lock.json ./` | Copiar la definición de dependencias antes que el código |
| `RUN npm ci` | Instalar las versiones registradas en el archivo de bloqueo |
| `ARG` y `ENV VITE_POKEAPI_BASE_URL` | Proporcionar a Vite la URL recibida durante la construcción |
| `RUN … npm run build` | Comprobar que existe la variable y generar `dist` |
| `COPY --from=build` | Copiar el resultado de una etapa a la siguiente |
| `USER nginx` | Ejecutar el servidor con un usuario sin privilegios de root |
| `EXPOSE 8080` | Documentar el puerto interno del servidor |
| `HEALTHCHECK` | Comprobar periódicamente que el servidor responde |
| `ENTRYPOINT` y `CMD` | Mantener Nginx en primer plano dentro del contenedor |

![Dockerfile multietapa utilizado en la práctica](evidencias/03-dockerfile-multietapa.png)

## 8. Docker Compose y configuración de Nginx

El archivo [docker-compose.yml](docker-compose.yml) define el servicio `web`:

```yaml
name: tas7-pokemon-pablo
services:
  web:
    image: tas7-pokemon-pablo:local
    build:
      context: .
      dockerfile: Dockerfile
      args:
        VITE_POKEAPI_BASE_URL: ${VITE_POKEAPI_BASE_URL:?Define VITE_POKEAPI_BASE_URL en el archivo .env}
    ports:
      - "127.0.0.1:${APP_PORT:-8097}:8080"
    read_only: true
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=32m
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    mem_limit: 128m
    cpus: 0.5
```

Compose lee los valores del `.env` y utiliza `build.args` para pasar la URL al Dockerfile. La expresión con `:?` exige que la variable esté definida. El comando `docker compose config` permite revisar la configuración resultante. [Interpolación de variables en Compose](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [argumentos de construcción](https://docs.docker.com/reference/compose-file/build/#args).

El puerto `8097` de Windows se dirige al `8080` del contenedor y solo se publica en `127.0.0.1`. El sistema de archivos se configura como de solo lectura, con un directorio temporal para Nginx. Se limita el servicio a **128 MB de memoria y 0,5 CPU**.

El archivo [nginx.conf](nginx.conf) configura el directorio `/usr/share/nginx/html`, el puerto `8080`, los archivos temporales en `/tmp` y la entrega de `index.html` para las rutas de la aplicación.

![Configuración de Compose con las variables resueltas](evidencias/04-docker-compose-config.png)

## 9. Compilación y despliegue local

Primero se revisó y compiló el código React:

```powershell
npm run lint
npm run build
```

Ambos comandos finalizaron correctamente.

![Revisión de código y compilación local correctas](evidencias/05-lint-y-compilacion-react.png)

Después se construyó la imagen y se ejecutó el servicio:

```powershell
docker compose --progress plain build
docker compose up -d --wait
docker compose ps
```

`build` construye la imagen siguiendo el Dockerfile. `up -d` inicia el contenedor en segundo plano y `--wait` espera a que esté listo. El servicio quedó en estado **healthy**.

![Construcción de la imagen terminada](evidencias/06-construccion-imagen-docker.png)

Se verificó la configuración del servidor y su usuario:

```powershell
docker compose exec -T web nginx -t
docker compose exec -T web id
```

Nginx indicó que la configuración era válida. El proceso utilizó el usuario `nginx`, con UID `101`.

![Contenedor saludable, configuración válida y usuario nginx](evidencias/07-contenedor-activo-y-saludable.png)

La aplicación se abrió en **http://localhost:8097**. La comprobación HTTP devolvió **200**. Docker informó un tamaño de **28 623 353 bytes** para la imagen final, aproximadamente **28,6 MB**. También se comprobó que esa imagen no incluyera Node.js ni el archivo `.env` local.

![Respuesta HTTP y comprobaciones de la imagen final](evidencias/13-verificacion-imagen-y-http.png)

## 10. Pruebas de funcionamiento

Se realizaron trece comprobaciones en Google Chrome mediante Playwright. El resultado fue **13 de 13 correctas**. Los detalles están en [verificacion.json](verificacion.json) y el programa reproducible en [tests/verificar_navegador.py](tests/verificar_navegador.py).

| Comprobación | Resultado |
|---|---|
| Exactamente diez tarjetas con los primeros diez Pokémon | Correcto |
| Diez descripciones completas obtenidas de la API | Correcto |
| Diez descripciones en español | Correcto |
| Las diez imágenes se descargaron correctamente | Correcto |
| Sin errores de JavaScript en la carga | Correcto |
| Escritorio sin desplazamiento horizontal | Correcto |
| Consulta real al listado de diez elementos | Correcto |
| Los detalles y las especies respondieron correctamente | Correcto |
| Móvil de 390 px sin desplazamiento horizontal | Correcto |
| Las diez tarjetas permanecen disponibles en móvil | Correcto |
| Un error HTTP simulado muestra un mensaje comprensible | Correcto |
| El fallo no presenta tarjetas incompletas como datos reales | Correcto |
| Reintentar recupera diez tarjetas con respuestas reales | Correcto |

![Resumen de los resultados del navegador](evidencias/14-resumen-pruebas-navegador.png)

### 10.1. Vista móvil

Se verificó una pantalla de **390 píxeles de ancho**. La cuadrícula se reorganizó en dos columnas, las diez tarjetas siguieron disponibles y no apareció desplazamiento horizontal.

![Colección completa en una pantalla móvil](evidencias/10-vista-movil.png)

### 10.2. Error controlado y recuperación

Para comprobar el manejo de errores, la herramienta de pruebas simuló una respuesta **HTTP 503**. Esta captura corresponde a una prueba deliberada, no a una caída observada de la PokéAPI. La aplicación mostró el error y el botón de reintento.

![Mensaje ante un error HTTP 503 simulado](evidencias/11-error-controlado-api.png)

Después se retiró la simulación y se pulsó **Volver a intentar**. La aplicación volvió a consultar la API real y recuperó las diez tarjetas.

![Recuperación de la colección después del reintento](evidencias/12-recuperacion-tras-reintento.png)

## 11. Detención del entorno

Al finalizar las pruebas se ejecutó:

```powershell
docker compose down
docker compose ps -a
```

Se eliminaron el contenedor del proyecto y su red de Compose. La imagen construida se conservó. La comprobación final confirmó que no quedaban contenedores del proyecto y que el **puerto 8097 estaba cerrado**. [Comando docker compose down](https://docs.docker.com/reference/cli/docker/compose/down/).

![Entorno detenido después de terminar las pruebas](evidencias/15-entorno-detenido.png)

Para volver a ver la aplicación:

```powershell
docker compose up -d --wait
```

Después se abre http://localhost:8097. Si se modificó el código o la URL de la API, se utiliza `docker compose up -d --build --wait`. Al terminar, se vuelve a ejecutar `docker compose down`.

## 12. Conclusiones

La práctica permitió integrar una interfaz React con una API externa y empaquetarla en un contenedor. La aplicación mostró exactamente diez Pokémon con nombre, imagen y descripción en español, y se validó tanto en escritorio como en móvil.

El Dockerfile de varias etapas separó la compilación del servidor final. La URL de la API se gestionó desde `.env` y se transmitió al proceso de construcción mediante Compose. También se comprobó la diferencia entre cambiar una variable antes de compilar y modificarla después de generar los archivos estáticos.

Las pruebas verificaron la carga de la colección y su recuperación ante un fallo controlado. Finalmente se detuvo el entorno, cumpliendo el último paso de la actividad.

## 13. Entrega y archivos

| Elemento | Estado |
|---|---|
| Aplicación React con diez tarjetas y datos de la PokéAPI | Completado y comprobado |
| `.env` local y `.env.example` | Preparados |
| `.dockerignore` y `.gitignore` | Configurados |
| Dockerfile de dos etapas | Construido y probado |
| Docker Compose con variable de construcción y puerto local | Validado |
| Ejecución y comprobaciones del navegador | Completadas |
| Detención del entorno | Comprobada |
| Informe Markdown con 15 capturas | Preparado |
| Publicación del informe y del proyecto en GitHub | Publicado en el repositorio enlazado al inicio |
| Audio personal MP3 de 60 segundos o más | Pendiente de grabar por el estudiante |

El enlace que debe entregarse corresponde a este **informe Markdown**. Además, se debe adjuntar una grabación personal en MP3 de al menos 60 segundos. El [guion de apoyo](guion_audio.md) facilita la explicación, pero no sustituye el archivo de audio.

El [README](README.md) reúne las instrucciones para ejecutar el proyecto.

## 14. Fuentes

1. Consigna TAS7 de Tendencias Tecnológicas, semana 7, proporcionada mediante imágenes del aula virtual.
2. [PokéAPI: documentación de la API](https://pokeapi.co/v2).
3. [Vite: variables de entorno y modos](https://vite.dev/guide/env-and-mode).
4. [Docker: construcción en varias etapas](https://docs.docker.com/build/building/multi-stage/).
5. [Docker Compose: interpolación de variables](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/).
6. [Docker Compose: argumentos de construcción](https://docs.docker.com/reference/compose-file/build/#args).
7. [Docker Compose: comando down](https://docs.docker.com/reference/cli/docker/compose/down/).
