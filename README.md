# Foundry Speech Text

Aplicación de ejemplo para convertir texto en voz, transcribir audio y traducir voz entre español e inglés mediante Azure Speech. Incluye una interfaz web local y una herramienta de terminal para traducción de voz.

## Funcionalidades

- **Texto a voz:** escribe un texto y genera un archivo WAV que puedes escuchar o descargar.
- **Voz a texto:** sube un archivo WAV o habla por el micrófono para ver la transcripción en tiempo real.
- **Traducción de voz:** desde la terminal, elige español o inglés y muestra lo que dijiste junto con su traducción al otro idioma.

## Requisitos

- Node.js y npm.
- Un recurso de Azure Speech con su endpoint y clave.
- Un navegador con acceso al micrófono para la transcripción en tiempo real.
- Para `deteccion.js`: Linux con PulseAudio o PipeWire compatible y FFmpeg con soporte para PulseAudio.

## Instalación y configuración

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone https://github.com/Pineda-25/foundry-speech-text.git
   cd foundry-speech-text
   npm install
   ```

2. Crea tu archivo de configuración local:

   ```bash
   cp .env.example .env
   ```

3. Edita `.env` y completa `SPEECH_ENDPOINT` y `SPEECH_KEY` con los datos de tu recurso de Azure Speech. Puedes cambiar `SPEECH_VOICE` y `SPEECH_LANGUAGE` según la voz y el idioma que quieras utilizar.

   | Variable | Uso |
   | --- | --- |
   | `SPEECH_ENDPOINT` | Endpoint del recurso de Azure Speech. |
   | `SPEECH_KEY` | Clave del recurso de Azure Speech. |
   | `SPEECH_VOICE` | Voz para la síntesis; por defecto, `es-VE-PaolaNeural`. |
   | `SPEECH_LANGUAGE` | Idioma de reconocimiento de la interfaz; por defecto, `es-ES`. |

El archivo `.env` está excluido de Git. Mantén tus credenciales allí y no las incluyas en `.env.example`.

## Uso de las tareas

Para usar las dos interfaces web, inicia primero el servidor:

```bash
npm start
```

El servidor escucha en `localhost:3000`. Para detenerlo, pulsa `Ctrl + C` en la terminal.

### 1. Texto a voz

Abre [generar.html](http://localhost:3000/generar.html), escribe un texto y pulsa **Generar WAV**. La aplicación envía el texto a Azure Speech y devuelve un archivo WAV que puedes escuchar y descargar.

### 2. Voz a texto

Abre [transcribir.html](http://localhost:3000/transcribir.html). Puedes seleccionar un archivo WAV y pulsar **Transcribir audio**, o iniciar el micrófono para ver la transcripción mientras hablas. El navegador solicitará permiso para acceder al micrófono.

### 3. Traducción de voz

Ejecuta en la terminal:

```bash
node deteccion.js
```

Escribe `e` para hablar en español o `i` para hablar en inglés y pulsa Enter. El programa utiliza el micrófono predeterminado y muestra el texto reconocido y su traducción al otro idioma. Para cambiar de idioma, detén el programa con `Ctrl + C` y vuelve a iniciarlo.

## Ejemplo de síntesis por terminal

El archivo `genera-wav.js` conserva el ejemplo de texto fijo. Para generar `salida.wav` en el directorio actual:

```bash
node genera-wav.js
```

Si el archivo ya existe, se sobrescribe.

## Estructura del proyecto

| Archivo | Función |
| --- | --- |
| `server.js` | Servidor Express, rutas de la interfaz y reconocimiento de micrófono en tiempo real. |
| `generar.html` | Interfaz para convertir texto en audio. |
| `transcribir.html` | Interfaz para transcribir archivos WAV o voz del micrófono. |
| `leer-wav.js` | Reconocimiento del contenido de un archivo WAV. |
| `deteccion.js` | Captura y traducción de voz desde la terminal. |
| `genera-wav.js` | Ejemplo independiente de síntesis con texto fijo. |
| `.env.example` | Plantilla de configuración sin credenciales. |

## Videos de ejemplo

### Texto a voz

Demostración de cómo escribir un texto, generar un archivo WAV y escuchar el resultado:

https://github.com/user-attachments/assets/6b950a17-4831-4bfd-8f9d-d9fc18731080

### Voz a texto

Demostración de cómo usar la interfaz para transcribir voz:

https://github.com/user-attachments/assets/e2694e8a-6d9d-4fd2-a663-d062074e7aab
