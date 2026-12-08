# PokéAtlas — TAS7

Aplicación React que consulta la PokéAPI y muestra exactamente **10 Pokémon** con nombre, imagen y descripción. Proyecto de Pablo Ortega, Instituto Sudamericano.

![PokéAtlas con diez tarjetas](evidencias/08-aplicacion-diez-pokemon.png)

- [Informe de la práctica y capturas](informe.md).
- [Guion para grabar el audio personal](guion_audio.md).
- [Resultados de las comprobaciones](verificacion.json).

## Ejecutar con Docker Compose

Necesitas Docker Desktop iniciado y conexión a Internet para consultar la API y descargar las imágenes.

```powershell
git clone https://github.com/pablo10e36366/practica-pokemon-dockerfile-semana7.git
cd practica-pokemon-dockerfile-semana7
Copy-Item .env.example .env
docker compose up -d --build --wait
```

Abre **http://localhost:8097**. Si ya tienes un `.env`, conserva tu configuración en vez de sobrescribirla. El puerto se puede modificar con `APP_PORT`.

Para terminar:

```powershell
docker compose down
```

La práctica se dejó detenida después de validarla. La imagen permanece disponible para volver a iniciar el proyecto.

## Configuración

```dotenv
VITE_POKEAPI_BASE_URL=https://pokeapi.co/api/v2/
APP_PORT=8097
```

Compose lee `.env` y pasa `VITE_POKEAPI_BASE_URL` como argumento a la etapa de construcción. Vite incorpora ese valor al JavaScript al compilar: **si cambias la URL, vuelve a construir la imagen**. Esta variable es pública y no debe contener credenciales. Los archivos `.env` locales no se publican ni se envían al contexto de construcción.

El Dockerfile compila con Node.js y copia únicamente el resultado a una imagen Nginx. El servidor utiliza el usuario `nginx`, escucha en el puerto interno `8080` y se publica solo en la interfaz local de Windows. Compose limita el contenedor a 128 MB de memoria y 0,5 CPU.

## Desarrollo sin contenedor

Con una versión de Node.js compatible con Vite:

```powershell
Copy-Item .env.example .env
npm ci
npm run dev -- --host 127.0.0.1
```

La aplicación necesita el listado `/pokemon?limit=10&offset=0`, los detalles `/pokemon/{nombre}/` y las descripciones de `/pokemon-species/{id}/`. Elige el texto en español y usa inglés como alternativa si una especie no tiene traducción. En la prueba, las diez descripciones estuvieron en español.

## Verificación opcional del navegador

Se incluyen las comprobaciones realizadas con Python, Playwright y Google Chrome:

```powershell
python -m pip install -r tests/requirements.txt
docker compose up -d --build --wait
python tests/verificar_navegador.py
docker compose down
```

El programa comprueba las diez tarjetas, las imágenes, las descripciones, el diseño móvil y la recuperación después de un **error HTTP 503 simulado**. La carga normal y la recuperación consultan la API real. Guarda los resultados de ejecución en `.local` y actualiza las capturas de `evidencias`.

## Entrega

Entrega el enlace de [informe.md](informe.md) y adjunta al aula virtual tu grabación personal en **MP3 de al menos 60 segundos**. El archivo [guion_audio.md](guion_audio.md) sirve como guía para explicarlo con tus palabras.
