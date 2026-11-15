import { useCallback, useEffect, useRef, useState } from "react";
import { speechInputSupported } from "../lib/speech";

const ERRORS = {
  "not-allowed": "Microphone is blocked. Click the lock icon in the address bar and allow the microphone.",
  "service-not-allowed": "Microphone is blocked. Click the lock icon in the address bar and allow the microphone.",
  "no-speech": "I did not hear anything. Tap the mic and try again.",
  "audio-capture": "No microphone was found on this device.",
  network: "Voice typing needs an internet connection (the browser sends audio to its speech service).",
  "language-not-supported": "This language is not supported for voice typing in your browser.",
};

/**
 * Voice typing. While you speak, the words appear live in the box.
 *  getText()  -> current text of the box (so speech is appended, not replaced)
 *  onText(t)  -> called with the full new text
 */
export default function useSpeechInput({ lang, getText, onText }) {
  const supported = speechInputSupported();
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef(null);
  const baseRef = useRef("");
  const handlers = useRef({ getText, onText });
  handlers.current = { getText, onText };

  const stop = useCallback(() => { try { recRef.current?.stop(); } catch { /* already stopped */ } }, []);

  const start = useCallback(() => {
    if (!supported) return;
    setError("");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    baseRef.current = handlers.current.getText().replace(/\s+$/, "");

    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      let finalText = "";
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        (r.isFinal ? (finalText += r[0].transcript) : (interim += r[0].transcript));
      }
      const spoken = `${finalText}${interim}`.trim();
      handlers.current.onText(baseRef.current ? `${baseRef.current} ${spoken}` : spoken);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") setError(ERRORS[e.error] || `Voice typing error: ${e.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);

    recRef.current = rec;
    try { rec.start(); } catch { setListening(false); }
  }, [lang, supported]);

  const toggle = useCallback(() => (listening ? stop() : start()), [listening, start, stop]);

  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* ignore */ } }, []);

  return { supported, listening, error, clearError: () => setError(""), toggle, stop };
}
