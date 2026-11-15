const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export function statusKey(row) {
  return row.status === "UNVERIFIED" && !(row.your_match || []).length ? "UNCHECKABLE" : row.status;
}

export function tableToCsv(rows) {
  const head = ["Scheme", "Department", "Status", "Your matching conditions", "Other conditions",
                "Where to apply", "Documents", "Source"];
  const lines = rows.map((r) =>
    [
      r.scheme_name, r.department, r.status_label,
      (r.your_match || []).join(" | "), (r.other_conditions || []).join(" | "),
      [...(r.where_to_apply || []), ...(r.apply_links || [])].join(" > "),
      (r.documents || []).join(" | "), r.source_url || "",
    ].map(q).join(",")
  );
  return "﻿" + [head.map(q).join(","), ...lines].join("\r\n"); // BOM: Excel reads Hindi correctly
}

export function downloadCsv(rows) {
  const blob = new Blob([tableToCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "neetinex_schemes.csv";
  a.click();
  URL.revokeObjectURL(url);
}
