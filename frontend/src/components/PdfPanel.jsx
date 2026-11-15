import { useCallback, useEffect, useRef, useState } from "react";
import { FileUp, Trash2, FileText, CheckCircle2, Loader2 } from "lucide-react";
import ChatShell from "./ChatShell";
import { askPdf, deletePdf, uploadPdf } from "../lib/api";

let counter = 0;
const nextId = () => `p${++counter}`;
const MAX_MB = 50;

export default function PdfPanel({ newChatSignal = 0 }) {
  const [doc, setDoc] = useState(null);          // { id, name }
  const [messages, setMessages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const busy = useRef(false);

  // header "New chat": clear the conversation but keep the uploaded PDF
  useEffect(() => { if (newChatSignal) setMessages([]); }, [newChatSignal]);

  const removeCurrent = useCallback(async (current) => {
    if (!current) return true;
    try { await deletePdf(current.id); return true; }
    catch (e) { setError(`Could not remove the old PDF: ${e.message}`); return false; }
  }, []);

  const handleFile = useCallback(async (file) => {
    setError("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF files are supported.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File is larger than ${MAX_MB} MB.`);
    if (uploading) return;

    setUploading(true);
    try {
      if (doc && !(await removeCurrent(doc))) return;
      setDoc(null);
      setMessages([]);
      const data = await uploadPdf(file);
      setDoc({ id: data.document_id, name: file.name });
    } catch (e) {
      setError(`PDF upload failed: ${e.message}`);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }, [doc, uploading, removeCurrent]);

  const remove = async () => {
    if (await removeCurrent(doc)) { setDoc(null); setMessages([]); setError(""); }
  };

  const send = useCallback(async (text) => {
    if (!doc || busy.current) return;
    busy.current = true;
    setMessages((m) => [...m, { id: nextId(), role: "user", content: text }]);
    setAsking(true);
    try {
      const data = await askPdf(doc.id, text);
      setMessages((m) => [...m, {
        id: nextId(), role: "assistant", content: data?.answer || "No answer received.", sources: data?.sources || [],
      }]);
    } catch (e) {
      setMessages((m) => [...m, { id: nextId(), role: "assistant", error: true, content: e.message }]);
    } finally {
      setAsking(false);
      busy.current = false;
    }
  }, [doc]);

  const empty = (
    <div className="mx-auto max-w-lg px-2 pt-8 text-center text-sm text-muted">
      <FileText className="mx-auto mb-3 text-accent-1" size={34} />
      {doc
        ? <>Your PDF is ready. Ask anything about <b className="text-ink">{doc.name}</b>. Answers show the PDF page they came from.</>
        : "Upload a PDF above (scanned or digital, Hindi or English) to start chatting with your document."}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 px-4 pt-2 sm:px-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3 transition ${drag ? "ring-2 ring-accent-1" : ""}`}
      >
        {uploading ? (
          <p className="flex items-center gap-2 text-sm"><Loader2 size={18} className="animate-spin text-accent-1" />
            Extracting text / running OCR and indexing PDF… this can take a minute for scanned files.</p>
        ) : doc ? (
          <p className="flex min-w-0 items-center gap-2 text-sm">
            <CheckCircle2 size={18} className="shrink-0 text-ok" />
            <span className="truncate">Active PDF: <b>{doc.name}</b></span>
          </p>
        ) : (
          <p className="text-sm text-muted">Drag a PDF here, or choose a file →</p>
        )}
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => handleFile(e.target.files?.[0])} />
          <button className="btn-accent" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <FileUp size={16} /> {doc ? "Replace PDF" : "Upload PDF"}
          </button>
          {doc && (
            <button className="btn-ghost" disabled={uploading} onClick={remove}><Trash2 size={15} /> Remove</button>
          )}
        </div>
      </div>
      {error && <p className="rounded-xl border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}
      </div>

      <ChatShell
        messages={messages}
        loading={asking}
        loadingText="Reading your document..."
        empty={empty}
        disabled={!doc || uploading}
        placeholder={doc ? `Asking from: ${doc.name}…` : "Upload a PDF above to ask questions…"}
        onSend={send}
        onAttach={() => fileRef.current?.click()}
        attachTitle="Upload / replace PDF"
      />
    </div>
  );
}
