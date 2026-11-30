import 'dotenv/config';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const { SPEECH_ENDPOINT, SPEECH_KEY } = process.env;
if (!SPEECH_ENDPOINT || !SPEECH_KEY) {
  console.error('Configura SPEECH_ENDPOINT y SPEECH_KEY en .env');
  process.exit(1);
}

// Elegimos el idioma que vamos a hablar antes de activar el micrófono.
const entrada = createInterface({ input: process.stdin, output: process.stdout });
let opcion;
do {
  opcion = (await entrada.question('¿Qué idioma hablarás? [e] Español / [i] Inglés: ')).trim().toLowerCase();
} while (opcion !== 'e' && opcion !== 'i');
entrada.close();

const configuracion = sdk.SpeechTranslationConfig.fromEndpoint(new URL(SPEECH_ENDPOINT), SPEECH_KEY);
configuracion.speechRecognitionLanguage = opcion === 'e' ? 'es-ES' : 'en-US';
configuracion.addTargetLanguage(opcion === 'e' ? 'en' : 'es');

// FFmpeg captura el micrófono predeterminado de Linux en formato PCM.
const flujo = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
const audio = sdk.AudioConfig.fromStreamInput(flujo);
const reconocedor = new sdk.TranslationRecognizer(configuracion, audio);
const ffmpeg = spawn('ffmpeg', [
  '-loglevel', 'error', '-f', 'pulse', '-i', 'default',
  '-ar', '16000', '-ac', '1', '-f', 's16le', 'pipe:1'
]);

let detenido = false;
function detener() {
  if (detenido) return;
  detenido = true;
  ffmpeg.kill();
  flujo.close();
  reconocedor.stopContinuousRecognitionAsync(() => {
    reconocedor.close();
    console.log('\nMicrófono detenido.');
  }, (error) => {
    console.error('Error al detener:', error);
    reconocedor.close();
  });
}

ffmpeg.stdout.on('data', (datos) => {
  if (!detenido) flujo.write(datos);
});
ffmpeg.stderr.on('data', (datos) => console.error('FFmpeg:', datos.toString()));
ffmpeg.on('error', (error) => {
  console.error('No se pudo iniciar FFmpeg:', error.message);
  detener();
});
ffmpeg.on('close', (codigo) => {
  if (!detenido) {
    console.error(`FFmpeg terminó (código ${codigo}). Revisa el micrófono.`);
    detener();
  }
});

reconocedor.recognized = (_emisor, evento) => {
  if (evento.result.reason !== sdk.ResultReason.TranslatedSpeech) return;
  const original = evento.result.text;
  const traduccion = evento.result.translations.get(opcion === 'e' ? 'en' : 'es');
  const idiomaOriginal = opcion === 'e' ? 'Español' : 'Inglés';
  const idiomaTraduccion = opcion === 'e' ? 'Inglés' : 'Español';
  console.log(`\nHablaste (${idiomaOriginal}): ${original}`);
  console.log(`Traducción (${idiomaTraduccion}): ${traduccion || 'No disponible'}\n`);
};
reconocedor.canceled = (_emisor, evento) => {
  if (evento.reason === sdk.CancellationReason.Error) console.error('Error de Azure:', evento.errorDetails);
  detener();
};

reconocedor.startContinuousRecognitionAsync(() => {
  console.log(`Escuchando en ${opcion === 'e' ? 'español' : 'inglés'}. Pulsa Ctrl + C para detener.`);
}, (error) => {
  console.error('Error al iniciar el reconocimiento:', error);
  detener();
});
process.on('SIGINT', detener);
