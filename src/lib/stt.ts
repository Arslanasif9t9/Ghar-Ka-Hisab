// One-tap Urdu speech-to-text — guarded wrapper around expo-speech-recognition.
// Agar native module maujood na ho (Expo Go / build issue) to sab kuch chup-chaap
// no-op ho jata hai aur screen keyboard-mic par fall back kar leti hai. App kabhi crash nahi.
import { useCallback, useEffect, useRef, useState } from 'react';

let Mod: any = null;
try {
  // dynamic require — agar module na ho to catch
  Mod = require('expo-speech-recognition')?.ExpoSpeechRecognitionModule ?? null;
} catch {
  Mod = null;
}

export function sttAvailable(): boolean {
  try {
    return !!Mod && typeof Mod.start === 'function' && typeof Mod.requestPermissionsAsync === 'function';
  } catch {
    return false;
  }
}

// Urdu dictation hook. onText(finalOrInterimTranscript) har result par call hota hai.
export function useDictation(onText: (t: string) => void) {
  const [listening, setListening] = useState(false);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const available = sttAvailable();

  useEffect(() => {
    if (!available) return;
    const subs: any[] = [];
    try {
      subs.push(Mod.addListener('result', (e: any) => {
        const t = e?.results?.[0]?.transcript;
        if (t) onTextRef.current(String(t));
      }));
      subs.push(Mod.addListener('end', () => setListening(false)));
      subs.push(Mod.addListener('error', () => setListening(false)));
    } catch {}
    return () => { subs.forEach((s) => { try { s.remove(); } catch {} }); };
  }, [available]);

  const start = useCallback(async () => {
    if (!sttAvailable()) return false;
    try {
      const perm = await Mod.requestPermissionsAsync();
      if (!perm?.granted) return false;
      Mod.start({
        lang: 'ur-PK',
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        // Khamoshi par foran band na ho — ammi ko sochne ka waqt mile (~3 second)
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 4000,
        },
      });
      setListening(true);
      return true;
    } catch {
      setListening(false);
      return false;
    }
  }, []);

  const stop = useCallback(() => {
    try { Mod.stop(); } catch {}
    setListening(false);
  }, []);

  return { available, listening, start, stop };
}
