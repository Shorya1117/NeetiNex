import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Plus, Square } from "lucide-react";
import Message from "./Message";
import useSpeechInput from "../hooks/useSpeechInput";
import { useSpeech } from "../hooks/useSpeechOutput";

/**
 * Messages (scrolling) + a ChatGPT-style composer that stays fixed at the bottom.
 * Composer: auto-growing box, Enter = send, Shift+Enter = new line, mic (voice typing),
 * optional "+" attach button.
 */
export default function ChatShell({
  messages, loading, loadingText, empty, placeholder, disabled, onSend, onAttach, attachTitle, draft,
}) {
  const [text, setText] = useState("");
  const textRef = useRef("");
  const endRef = useRef(null);
  const listRef = useRef(null);
  const boxRef = useRef(null);
  const speech = useSpeech();

  const update = (v) => { textRef.current = v; setText(v); };
  const mic = useSpeechInput({ lang: speech.micLang, getText: () => textRef.current, onText: update });

  // allow the parent to push text into the box (e.g. example prompts)
  useEffect(() => { if (draft?.text) { update(draft.text); boxRef.current?.focus(); } }, [draft]);

  // auto-grow textarea
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [text]);

  // New answer -> show its START (long tables must not open at the bottom);
  // new question / loading dots -> keep the bottom in view.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (messages.length === 0) { list.scrollTo({ top: 0 }); return; }
    const last = messages[messages.length - 1];
    const el = last && last.role === "assistant" && !loading
      ? list.querySelector(`[data-mid="${last.id}"]`) : null;
    if (el) {
      // scroll ONLY the message list (scrollIntoView would also move the whole page)
      const top = list.scrollTop + el.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
      list.scrollTo({ top, behavior: "smooth" });
    } else {
      list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  // optional: read every new answer aloud
  const lastSpoken = useRef(null);
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!speech.autoRead || !last || last.role !== "assistant" || last.error || lastSpoken.current === last.id) return;
    lastSpoken.current = last.id;
    speech.speak(last.id, last.content);
  }, [messages, speech]);

  const submit = (e) => {
    e?.preventDefault();
    const value = textRef.current.trim();
    if (!value || loading || disabled) return;
    if (mic.listening) mic.stop();
    speech.stop();
    update("");
    onSend(value);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };

  const canSend = text.trim() && !loading && !disabled;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-3 sm:px-6">
        <div className="mx-auto w-full max-w-5xl">
          {messages.length === 0 ? empty : (
            <div className="space-y-5">
              {messages.map((m) => <div key={m.id} data-mid={m.id}><Message message={m} /></div>)}
            </div>
          )}
          {loading && (
            <div className="mt-5 flex justify-start">
              <div className="glass flex items-center gap-3 rounded-2xl rounded-bl-md px-4 py-3 text-sm text-muted">
                <span className="flex gap-1">{[0, 1, 2].map((i) => <i key={i} className="dot h-1.5 w-1.5 rounded-full bg-accent-1" />)}</span>
                {loadingText}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* ---- composer: pinned to the bottom, always visible ---- */}
      <form onSubmit={submit} className="shrink-0 px-3 pb-3 pt-1 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          {(mic.error || speech.notice) && (
            <p className="mb-2 rounded-xl border border-warn/30 bg-warn/10 px-3 py-1.5 text-xs text-warn" role="status">
              {mic.error || speech.notice}
            </p>
          )}
          <div className={`glass-strong flex items-end gap-1.5 rounded-[26px] border p-2 transition ${mic.listening ? "border-bad/60 shadow-[0_0_0_3px_rgb(var(--bad)/.15)]" : "border-white/15 focus-within:border-accent-1/60"}`}>
            {onAttach && (
              <button type="button" className="icon-btn" title={attachTitle || "Attach"} onClick={onAttach} aria-label={attachTitle || "Attach"}>
                <Plus size={20} />
              </button>
            )}
            <textarea
              ref={boxRef}
              rows={1}
              value={text}
              onChange={(e) => update(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={disabled}
              placeholder={mic.listening ? "Listening… bolna shuru kijiye" : placeholder}
              aria-label="Message"
              className="max-h-[168px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-snug text-ink placeholder:text-muted/70 focus:outline-none disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => speech.setMicLang(speech.micLang === "hi-IN" ? "en-IN" : "hi-IN")}
              title="Voice language (tap to switch)"
              className="h-9 shrink-0 self-end rounded-full border border-white/15 px-2.5 text-xs font-bold text-muted transition hover:text-ink"
            >
              {speech.micLang === "hi-IN" ? "हिं" : "EN"}
            </button>
            <button
              type="button"
              onClick={mic.toggle}
              disabled={!mic.supported || disabled}
              title={mic.supported ? (mic.listening ? "Stop listening" : "Speak (voice typing)") : "Voice typing needs Chrome or Edge"}
              aria-label="Voice typing"
              aria-pressed={mic.listening}
              className={`icon-btn ${mic.listening ? "!bg-bad/25 !text-bad animate-pulse" : ""}`}
            >
              <Mic size={19} />
            </button>
            <button type="submit" disabled={!canSend} title="Send" aria-label="Send"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white transition enabled:hover:brightness-110 enabled:active:scale-95 disabled:opacity-30"
                    style={{ background: "linear-gradient(135deg, rgb(var(--accent-1)), rgb(var(--accent-2)))" }}>
              {loading ? <Square size={14} fill="currentColor" /> : <ArrowUp size={19} />}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted/80">
            NeetiNex uses official government sources. Always verify important details on the official page.
          </p>
        </div>
      </form>
    </div>
  );
}
