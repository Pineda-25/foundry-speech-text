import express from 'express';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import { transcribirAudio } from './leer-wav.js';

const app = express();
const { SPEECH_ENDPOINT, SPEECH_KEY, SPEECH_VOICE } = process.env;

app.use(express.json());

app.get(['/', '/generar.html'], (req, res) => {
  res.sendFile(fileURLToPath(new URL('./generar.html', import.meta.url)));
});

app.get('/transcribir.html', (req, res) => {
  res.sendFile(fileURLToPath(new URL('./transcribir.html', import.meta.url)));
});

app.post('/api/texto-a-voz', (req, res) => {
  const texto = req.body?.texto;
  if (typeof texto !== 'string' || !texto.trim()) {
    return res.status(400).send('Escribe un texto para generar el audio.');
  }

  try {
    const configuracion = sdk.SpeechConfig.fromEndpoint(new URL(SPEECH_ENDPOINT), SPEECH_KEY);
    configuracion.speechSynthesisVoiceName = SPEECH_VOICE || 'es-VE-PaolaNeural';
    configuracion.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff16Khz16BitMonoPcm;
    const sintetizador = new sdk.SpeechSynthesizer(configuracion, null);

    sintetizador.speakTextAsync(texto.trim(), (resultado) => {
      sintetizador.close();
      if (resultado.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
        res.type('audio/wav').send(Buffer.from(resultado.audioData));
      } else {
        console.error('Error de Azure:', resultado.errorDetails);
        res.status(502).send('No se pudo generar el audio. Revisa la terminal.');
      }
    }, (error) => {
      sintetizador.close();
      console.error('Error de Azure:', error);
      res.status(502).send('No se pudo generar el audio. Revisa la terminal.');
    });
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).send('Ocurrió un error. Revisa la terminal.');
  }
});

app.post('/api/voz-a-texto', express.raw({ type: 'audio/wav', limit: '10mb' }), async (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).send('Envía un archivo WAV.');
  }

  try {
    const texto = await transcribirAudio(req.body);
    res.json({ texto });
  } catch (error) {
    console.error('Error al transcribir:', error.message);
    res.status(500).send('No se pudo transcribir el audio. Revisa la terminal.');
  }
});

const servidor = app.listen(3000, '127.0.0.1', () => {
  console.log('Servidor disponible en http://localhost:3000');
});

const conexiones = new WebSocketServer({ server: servidor, path: '/api/microfono' });

conexiones.on('connection', (conexion) => {
  let flujo;
  let reconocedor;
  try {
    const configuracion = sdk.SpeechConfig.fromEndpoint(new URL(SPEECH_ENDPOINT), SPEECH_KEY);
    configuracion.speechRecognitionLanguage = process.env.SPEECH_LANGUAGE || 'es-ES';
    flujo = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
    reconocedor = new sdk.SpeechRecognizer(configuracion, sdk.AudioConfig.fromStreamInput(flujo));

    const enviar = (tipo, texto) => {
      if (conexion.readyState === 1) conexion.send(JSON.stringify({ tipo, texto }));
    };
    reconocedor.recognizing = (_emisor, evento) => enviar('parcial', evento.result.text);
    reconocedor.recognized = (_emisor, evento) => {
      if (evento.result.reason === sdk.ResultReason.RecognizedSpeech) enviar('final', evento.result.text);
    };
    reconocedor.canceled = (_emisor, evento) => {
      if (evento.reason === sdk.CancellationReason.Error) enviar('error', 'No se pudo reconocer la voz.');
      conexion.close();
    };
    reconocedor.sessionStopped = () => conexion.close();
    reconocedor.startContinuousRecognitionAsync(() => enviar('listo', ''), (error) => {
      console.error('Error al iniciar reconocimiento:', error);
      enviar('error', 'No se pudo iniciar el reconocimiento.');
      conexion.close();
    });
    conexion.on('message', (datos, binario) => {
      if (binario) flujo.write(datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength));
      else if (datos.toString() === 'detener') flujo.close();
    });
  } catch (error) {
    console.error('Error del micrófono:', error.message);
    conexion.close();
  }
  conexion.on('close', () => {
    if (flujo) flujo.close();
    if (reconocedor) reconocedor.close();
  });
});
