import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertTriangle, Check, Copy, Volume2, VolumeX } from "lucide-react";
import Sources from "./Sources";
import EligibilityTable from "./EligibilityTable";
import { useSpeech } from "../hooks/useSpeechOutput";

function Actions({ message }) {
  const speech = useSpeech();
  const [copied, setCopied] = useState(false);
  const playing = speech.speakingId === message.id;

  const copy = async () => {
    try { await navigator.clipboard.writeText(message.content); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { /* clipboard blocked */ }
  };

  return (
    <div className="mt-2 flex items-center gap-1">
      {speech.supported && (
        <button className="icon-btn !h-8 !w-8" onClick={() => (playing ? speech.stop() : speech.speak(message.id, message.content))}
                title={playing ? "Stop reading" : "Read this answer aloud"} aria-label={playing ? "Stop reading" : "Read aloud"} aria-pressed={playing}>
          {playing ? <VolumeX size={16} className="text-accent-1" /> : <Volume2 size={16} />}
        </button>
      )}
      <button className="icon-btn !h-8 !w-8" onClick={copy} title="Copy answer" aria-label="Copy answer">
        {copied ? <Check size={16} className="text-ok" /> : <Copy size={16} />}
      </button>
    </div>
  );
}

export default function Message({ message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[70%]">
          <p className="mb-1 text-right text-[10px] font-bold tracking-widest text-muted">YOU</p>
          <div className="whitespace-pre-wrap rounded-2xl rounded-tr-md border border-white/10 bg-slate-500/20 px-4 py-2.5 text-[15px] text-ink backdrop-blur-xl">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  const hasTable = Boolean(message.table);
  return (
    <div className="flex justify-start">
      <div className={hasTable ? "w-full" : "max-w-[94%] sm:max-w-[80%]"}>
        <p className="mb-1 text-[10px] font-bold tracking-widest text-accent-1">NEETINEX</p>
        <div className="glass rounded-2xl rounded-tl-md px-4 py-3 text-[15px]">
          {message.error ? (
            <p className="flex items-start gap-2 text-bad"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{message.content}</p>
          ) : (
            <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>
          )}
          {hasTable ? <EligibilityTable message={message} /> : <Sources sources={message.sources} />}
        </div>
        {!message.error && <Actions message={message} />}
      </div>
    </div>
  );
}
