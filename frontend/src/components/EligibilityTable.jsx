import { useState } from "react";
import { Download, ChevronDown, Info, HelpCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { downloadCsv, statusKey } from "../lib/csv";

const STATUS = {
  ELIGIBLE: { label: "Eligible", cls: "bg-ok/25 text-ok" },
  UNVERIFIED: { label: "Likely - verify", cls: "bg-warn/25 text-warn" },
  NEED_MORE_INFORMATION: { label: "Need more info", cls: "bg-info/25 text-info" },
  UNCHECKABLE: { label: "Check manually", cls: "bg-white/15 text-muted" },
};

const Dash = () => <span className="text-muted/70">-</span>;

function Bullets({ items, icon }) {
  if (!items?.length) return <Dash />;
  return (
    <ul className="space-y-1">
      {items.map((t, i) => (
        <li key={i} className="flex gap-1.5">
          {icon}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function ApplyCell({ row }) {
  const steps = row.where_to_apply || [];
  const links = row.apply_links || [];
  if (!steps.length && !links.length) return <span className="text-muted/70">Not specified in source</span>;
  return (
    <div className="space-y-1">
      {steps.map((t, i) => <p key={i}>{t}</p>)}
      {links.map((l, i) => (
        <a key={i} href={l} target="_blank" rel="noreferrer" className="block break-all text-accent-1 underline">{l}</a>
      ))}
    </div>
  );
}

function OtherCell({ row }) {
  const tell = row.need_to_tell || [];
  const other = row.other_conditions || [];
  if (!tell.length && !other.length) return <Dash />;
  const extra = (row.other_conditions_total || 0) - other.length;
  return (
    <div className="space-y-2">
      {tell.length > 0 && (
        <div>
          <p className="font-semibold text-info">Tell me:</p>
          <Bullets items={tell} icon={<HelpCircle size={14} className="mt-0.5 shrink-0 text-info" />} />
        </div>
      )}
      {other.length > 0 && (
        <div>
          <p className="font-semibold text-ink">Also check:</p>
          <ul className="list-disc space-y-1 pl-4">{other.map((t, i) => <li key={i}>{t}</li>)}</ul>
          {extra > 0 && <p className="mt-1 italic text-muted">+{extra} more</p>}
        </div>
      )}
    </div>
  );
}

export default function EligibilityTable({ message }) {
  const [showExcluded, setShowExcluded] = useState(false);
  const table = message.table || {};
  const rows = table.rows || [];
  const counts = table.counts || {};
  const notEligible = table.not_eligible || [];

  return (
    <div className="mt-3 space-y-2">
      {message.profile_summary?.length > 0 && (
        <p className="text-xs text-muted">
          <span className="font-semibold text-ink/90">Details used:</span> {message.profile_summary.join(" • ")}
        </p>
      )}
      {(message.assumptions || []).map((note, i) => (
        <p key={i} className="flex items-start gap-1.5 text-xs text-muted">
          <Info size={13} className="mt-0.5 shrink-0" /> {note}
        </p>
      ))}

      {rows.length > 0 && (
        <>
          <div className="glass-strong overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[1150px] border-collapse text-[13px] leading-snug">
              <thead>
                <tr className="bg-accent-1/20 text-left text-xs uppercase tracking-wide">
                  {["#", "Scheme", "Status", "Your conditions that match", "Other conditions / still needed",
                    "Where to apply", "Documents required", "Source"].map((h) => (
                    <th key={h} className="sticky top-0 border-b border-white/15 px-3 py-2.5 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const st = STATUS[statusKey(r)] || STATUS.UNCHECKABLE;
                  return (
                    <tr key={i} className="align-top transition hover:bg-white/5">
                      <td className="border-b border-white/10 px-3 py-3 text-muted">{i + 1}</td>
                      <td className="border-b border-white/10 px-3 py-3">
                        <p className="font-semibold text-white">{r.scheme_name}</p>
                        <p className="text-xs text-muted">{r.department}</p>
                      </td>
                      <td className="border-b border-white/10 px-3 py-3">
                        <span className={`chip whitespace-nowrap ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="border-b border-white/10 px-3 py-3">
                        <Bullets items={r.your_match} icon={<CheckCircle2 size={14} className="mt-0.5 shrink-0 text-ok" />} />
                      </td>
                      <td className="border-b border-white/10 px-3 py-3"><OtherCell row={r} /></td>
                      <td className="border-b border-white/10 px-3 py-3"><ApplyCell row={r} /></td>
                      <td className="border-b border-white/10 px-3 py-3">
                        {r.documents?.length ? (
                          <ul className="list-disc space-y-0.5 pl-4">{r.documents.map((d, j) => <li key={j}>{d}</li>)}</ul>
                        ) : <Dash />}
                      </td>
                      <td className="border-b border-white/10 px-3 py-3">
                        {r.source_url ? (
                          <a href={r.source_url} target="_blank" rel="noreferrer"
                             className="inline-flex items-center gap-1 whitespace-nowrap text-accent-1 underline">
                            Official page <ExternalLink size={12} />
                          </a>
                        ) : <Dash />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Eligible: {counts.ELIGIBLE || 0} • Likely (verify): {counts.UNVERIFIED || 0} • Need more info:{" "}
              {counts.NEED_MORE_INFORMATION || 0} • Check manually: {counts.UNCHECKABLE || 0} • Showing {rows.length} of{" "}
              {table.total_matching ?? rows.length}
            </p>
            <button className="btn-ghost" onClick={() => downloadCsv(rows)}>
              <Download size={15} /> Download table (CSV)
            </button>
          </div>
        </>
      )}

      {notEligible.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/5">
          <button onClick={() => setShowExcluded((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium">
            <span>❌ {table.not_eligible_count ?? notEligible.length} related scheme(s) you do NOT qualify for</span>
            <ChevronDown size={16} className={`transition ${showExcluded ? "rotate-180" : ""}`} />
          </button>
          {showExcluded && (
            <ul className="space-y-1 border-t border-white/10 px-4 py-2 text-sm">
              {notEligible.map((n, i) => (
                <li key={i}><b>{n.scheme_name}</b> <span className="text-muted">- {n.reason}</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
