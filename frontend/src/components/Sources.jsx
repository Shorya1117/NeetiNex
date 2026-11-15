import { ExternalLink, FileText } from "lucide-react";

function normalise(sources) {
  return (sources || [])
    .map((s) => {
      if (s && typeof s === "object") {
        if (s.page != null) return { type: "page", value: s.page };
        const v = s.url || s.source;
        return v ? { type: String(v).startsWith("http") ? "url" : "text", value: String(v) } : null;
      }
      const v = String(s ?? "").trim();
      if (!v || ["none", "null"].includes(v.toLowerCase())) return null;
      return { type: v.startsWith("http") ? "url" : "text", value: v };
    })
    .filter(Boolean);
}

export default function Sources({ sources }) {
  const items = normalise(sources);
  if (!items.length) return null;
  return (
    <div className="mt-3 border-t border-white/10 pt-2">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Sources / References</p>
      <div className="flex flex-wrap gap-2">
        {items.map((s, i) =>
          s.type === "url" ? (
            <a key={i} href={s.value} target="_blank" rel="noreferrer"
               className="chip max-w-full gap-1.5 bg-accent-2/20 text-ink hover:bg-accent-2/35 transition">
              <ExternalLink size={12} className="shrink-0" />
              <span className="truncate">{s.value.replace(/^https?:\/\//, "")}</span>
            </a>
          ) : (
            <span key={i} className="chip gap-1.5 bg-white/10 text-ink">
              <FileText size={12} />
              {s.type === "page" ? `PDF page ${s.value}` : s.value}
            </span>
          )
        )}
      </div>
    </div>
  );
}
