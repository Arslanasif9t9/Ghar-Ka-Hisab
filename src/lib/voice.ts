// Urdu awaaz (TTS) — Expo Go mein chalta hai. STT (bol kar likhna) keyboard mic se.
import * as Speech from 'expo-speech';
import { store$ } from '@/store/db';

export function speakUrdu(text: string) {
  try {
    if (!store$.settings.voice.peek()) return; // Settings mein آواز مدد off ho to khamosh
    Speech.stop();
    Speech.speak(text, { language: 'ur-PK', rate: 0.92, pitch: 1.0 });
  } catch {}
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {}
}
