import 'dotenv/config';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';

export function transcribirAudio(archivo) {
  const { SPEECH_ENDPOINT, SPEECH_KEY, SPEECH_LANGUAGE } = process.env;
  const configuracion = sdk.SpeechConfig.fromEndpoint(new URL(SPEECH_ENDPOINT), SPEECH_KEY);
  configuracion.speechRecognitionLanguage = SPEECH_LANGUAGE || 'es-ES';

  const audio = sdk.AudioConfig.fromWavFileInput(archivo);
  const reconocedor = new sdk.SpeechRecognizer(configuracion, audio);
  const fragmentos = [];
  let finalizado = false;

  return new Promise((resolve, reject) => {
    function finalizar(error) {
      if (finalizado) return;
      finalizado = true;
      reconocedor.stopContinuousRecognitionAsync(() => {
        reconocedor.close();
        if (error) reject(error);
        else resolve(fragmentos.join(' '));
      }, (errorAlDetener) => {
        reconocedor.close();
        reject(new Error(String(errorAlDetener)));
      });
    }

    reconocedor.recognized = (_emisor, evento) => {
      if (evento.result.reason === sdk.ResultReason.RecognizedSpeech) {
        fragmentos.push(evento.result.text);
      }
    };
    reconocedor.sessionStopped = () => finalizar();
    reconocedor.canceled = (_emisor, evento) => {
      if (evento.reason === sdk.CancellationReason.Error) {
        finalizar(new Error(evento.errorDetails));
      } else {
        finalizar();
      }
    };
    reconocedor.startContinuousRecognitionAsync(() => {}, (error) => {
      if (finalizado) return;
      finalizado = true;
      reconocedor.close();
      reject(new Error(String(error)));
    });
  });
}
