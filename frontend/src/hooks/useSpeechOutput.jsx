import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEVANAGARI, chunkText, pickVoice, speechOutputSupported, toSpeakable } from "../lib/speech";

const Ctx = createContext(null);
export const useSpeech = () => useContext(Ctx);

const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

/** Read-aloud for answers: one voice at a time, per-message play/stop. */
export function SpeechProvider({ children }) {
  const supported = speechOutputSupported();
  const [speakingId, setSpeakingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [autoRead, setAutoRead] = useState(() => read("nx_autoread", "0") === "1");
  const [micLang, setMicLang] = useState(() => read("nx_lang", "hi-IN"));
  const voicesRef = useRef([]);
  const tokenRef = useRef(0);

  useEffect(() => {
    if (!supported) return undefined;
    const load = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    const bye = () => window.speechSynthesis.cancel();
    window.addEventListener("beforeunload", bye);
    return () => { window.removeEventListener("beforeunload", bye); window.speechSynthesis.cancel(); };
  }, [supported]);

  const stop = useCallback(() => {
    tokenRef.current += 1;
    if (supported) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  const speak = useCallback((id, markdown) => {
    if (!supported) return;
    const text = toSpeakable(markdown);
    if (!text) return;
    window.speechSynthesis.cancel();
    const token = ++tokenRef.current;
    const lang = DEVANAGARI.test(text) ? "hi-IN" : "en-IN";
    const voice = pickVoice(voicesRef.current, lang) || (lang === "en-IN" ? pickVoice(voicesRef.current, "en-US") : null);
    setNotice(!voice && lang === "hi-IN" && voicesRef.current.length
      ? "No Hindi voice is installed on this device, so it may sound wrong. Add a Hindi voice in your system language settings." : "");
    const chunks = chunkText(text);
    setSpeakingId(id);
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = voice?.lang || lang;
      if (voice) u.voice = voice;
      u.rate = 0.98;
      u.onend = () => { if (token === tokenRef.current && i === chunks.length - 1) setSpeakingId(null); };
      u.onerror = () => { if (token === tokenRef.current) setSpeakingId(null); };
      window.speechSynthesis.speak(u);
    });
  }, [supported]);

  const toggleAutoRead = useCallback(() => {
    setAutoRead((v) => { write("nx_autoread", v ? "0" : "1"); if (v) stop(); return !v; });
  }, [stop]);
  const changeMicLang = useCallback((l) => { setMicLang(l); write("nx_lang", l); }, []);

  const value = useMemo(() => ({
    supported, speakingId, speak, stop, notice, autoRead, toggleAutoRead, micLang, setMicLang: changeMicLang,
  }), [supported, speakingId, speak, stop, notice, autoRead, toggleAutoRead, micLang, changeMicLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
