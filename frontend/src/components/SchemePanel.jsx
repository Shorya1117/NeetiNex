import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import ChatShell from "./ChatShell";
import { sendChat } from "../lib/api";

const EXAMPLES = [
  "I am in class 8, my father's annual income is 1 lakh, which scholarship can I get?",
  "main ek kisan hu jaipur me, meri income 2 lakh hai, agriculture ki schemes batao",
  "I am a 65 year old widow in Rajasthan, income 60000, which pension scheme can I get?",
  "palanhar yojana ke bare mein batao",
];

let counter = 0;
const nextId = () => `s${++counter}`;

export default function SchemePanel({ newChatSignal = 0 }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  // details the user told us earlier in this chat (kept only in this browser tab)
  const [profile, setProfile] = useState(null);
  const [topics, setTopics] = useState(null);
  const busy = useRef(false);

  const send = useCallback(async (text) => {
    if (busy.current) return;
    busy.current = true;
    setMessages((m) => [...m, { id: nextId(), role: "user", content: text }]);
    setLoading(true);
    try {
      const data = await sendChat(text, profile, topics);
      if (data?.success === false) throw new Error(data.error || "The assistant could not answer.");
      if (data?.profile) {
        setProfile(data.profile);
        setTopics(data.topic_keywords || null);
      }
      setMessages((m) => [...m, {
        id: nextId(), role: "assistant",
        content: data?.answer || "No answer text received from backend.",
        sources: data?.sources || [],
        table: data?.table || null,
        profile_summary: data?.profile_summary || null,
        assumptions: data?.assumptions || null,
      }]);
    } catch (err) {
      setMessages((m) => [...m, { id: nextId(), role: "assistant", error: true, content: err.message }]);
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }, [profile, topics]);

  const reset = () => { setProfile(null); setTopics(null); };

  // header "New chat" button
  useEffect(() => {
    if (!newChatSignal) return;
    setMessages([]); setProfile(null); setTopics(null);
  }, [newChatSignal]);

  const empty = (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-2 pt-4 text-center sm:pt-10">
      <img src="/logo.png" alt="" className="h-16 w-16 rounded-2xl object-cover shadow-glass" />
      <h2 className="mt-4 text-2xl font-bold text-white">How can NeetiNex help?</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Ask about Rajasthan or Central Government schemes, or just describe your situation (class, income,
        category, work) and I will build a comparison table of schemes you may qualify for. Hindi, Hinglish and English all work.
      </p>
      <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
        {EXAMPLES.map((ex) => (
          <button key={ex} onClick={() => send(ex)}
                  className="glass group rounded-xl p-3 text-left text-[13px] leading-snug text-ink/90 transition hover:bg-white/10">
            <Sparkles size={14} className="mb-1 text-accent-1" />
            {ex}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {profile && (
        <div className="flex justify-end px-4 pt-1 sm:px-6">
          <button onClick={reset} className="btn-ghost !py-1.5 text-xs" title="Forget the details I told you">
            <RotateCcw size={14} /> Reset my details
          </button>
        </div>
      )}
      <ChatShell
        messages={messages}
        loading={loading}
        loadingText="Searching scheme knowledge base..."
        empty={empty}
        placeholder="Ask about a scheme, or describe yourself…"
        onSend={send}
      />
    </div>
  );
}
