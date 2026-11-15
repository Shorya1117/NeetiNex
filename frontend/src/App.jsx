import { useEffect, useState } from "react";
import { Landmark, FileText, Plus, Volume2, VolumeX } from "lucide-react";
import SchemePanel from "./components/SchemePanel";
import PdfPanel from "./components/PdfPanel";
import { SpeechProvider, useSpeech } from "./hooks/useSpeechOutput";
import { checkHealth } from "./lib/api";

const TABS = [
  { id: "schemes", label: "Scheme Assistant", Icon: Landmark },
  { id: "pdf", label: "Document Chat (PDF)", Icon: FileText },
];

function Shell() {
  const [tab, setTab] = useState("schemes");
  const [online, setOnline] = useState(null);
  const [signals, setSignals] = useState({ schemes: 0, pdf: 0 });
  const speech = useSpeech();

  // Health check. One failed check is NOT "offline": the server can be busy
  // (e.g. OCR-ing a PDF), so we only show Offline after 2 failures in a row,
  // and we re-check as soon as the tab regains focus.
  useEffect(() => {
    let alive = true;
    let fails = 0;
    const tick = async () => {
      const ok = await checkHealth();
      if (!alive) return;
      fails = ok ? 0 : fails + 1;
      if (ok) setOnline(true);
      else if (fails >= 2) setOnline(false);
    };
    tick();
    const t = setInterval(tick, 10000);
    const onFocus = () => tick();
    window.addEventListener("focus", onFocus);
    return () => { alive = false; clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, []);

  const newChat = () => { speech.stop(); setSignals((s) => ({ ...s, [tab]: s[tab] + 1 })); };

  return (
    <>
      <div className="bg-blobs" aria-hidden><span /><span /><span /></div>
      <div className="glass mx-auto flex h-[100dvh] w-full max-w-[1500px] flex-col overflow-hidden sm:my-[2vh] sm:h-[96vh] sm:w-[96%] sm:rounded-[28px]">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="NeetiNex" className="h-10 w-10 rounded-xl object-cover" />
            <div>
              <h1 className="text-lg font-extrabold leading-tight text-white">NeetiNex</h1>
              <p className="text-xs text-muted">Government Scheme Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {speech.supported && (
              <button onClick={speech.toggleAutoRead} aria-pressed={speech.autoRead}
                      title="Read every new answer aloud"
                      className={`btn-ghost !px-3 !py-1.5 text-xs ${speech.autoRead ? "!border-accent-1/60 !bg-accent-1/15 text-white" : ""}`}>
                {speech.autoRead ? <Volume2 size={15} /> : <VolumeX size={15} />}
                <span className="hidden sm:inline">Auto-read</span>
              </button>
            )}
            <span className={`chip gap-2 border px-3 py-1 ${online ? "border-ok/30 bg-ok/10 text-ok" : online === false ? "border-bad/30 bg-bad/10 text-bad" : "border-white/15 bg-white/5 text-muted"}`}>
              <i className={`h-2 w-2 rounded-full ${online ? "bg-ok shadow-[0_0_8px_rgb(var(--ok))]" : online === false ? "bg-bad" : "bg-muted"}`} />
              {online ? "AI Online" : online === false ? "Offline" : "Connecting…"}
            </span>
            <button onClick={newChat} className="btn-accent !px-3.5 !py-1.5"><Plus size={16} /> New chat</button>
          </div>
        </header>

        <nav className="flex gap-1 px-4 pt-3 sm:px-6" role="tablist">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition sm:flex-none ${tab === id ? "bg-white/10 text-white shadow-inner" : "text-muted hover:text-ink"}`}>
              <Icon size={16} className={tab === id ? "text-accent-1" : ""} /> {label}
            </button>
          ))}
        </nav>

        {online === false && (
          <p className="mx-4 mt-3 rounded-xl border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad sm:mx-6">
            Backend is not reachable. Start it from the project root with <code className="rounded bg-black/30 px-1">uvicorn backend.api.main:app --reload</code>
          </p>
        )}

        {/* both panels stay mounted so a tab switch never loses the chat */}
        <main className="flex min-h-0 flex-1 flex-col pt-1">
          <div className={tab === "schemes" ? "flex min-h-0 flex-1 flex-col" : "hidden"}><SchemePanel newChatSignal={signals.schemes} /></div>
          <div className={tab === "pdf" ? "flex min-h-0 flex-1 flex-col" : "hidden"}><PdfPanel newChatSignal={signals.pdf} /></div>
        </main>
      </div>
    </>
  );
}

export default function App() {
  return <SpeechProvider><Shell /></SpeechProvider>;
}
