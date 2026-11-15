// All backend calls live here. Backend = the existing FastAPI app.
const BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path, options = {}, timeoutMs = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, { ...options, signal: controller.signal });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!res.ok) {
      const detail = (data && (data.detail || data.error)) || text || `HTTP ${res.status}`;
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  } catch (err) {
    if (err.name === "AbortError") throw new Error("The request took too long. Please try again.");
    if (err instanceof TypeError) throw new Error(`Cannot reach the backend at ${BASE}. Is uvicorn running?`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const json = (body, method = "POST") => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function checkHealth() {
  try {
    const data = await request("/health", {}, 8000);
    return data?.status === "healthy";
  } catch {
    return false;
  }
}

/** Scheme assistant: normal RAG answer, or a rule-engine comparison table. */
export function sendChat(message, profile, topics) {
  return request("/chat", json({ message, profile: profile || null, topics: topics || null }), 90000);
}

export function uploadPdf(file) {
  const form = new FormData();
  form.append("file", file);
  return request("/pdf/upload", { method: "POST", body: form }, 300000);
}

export function askPdf(documentId, question) {
  return request("/pdf/chat", json({ document_id: documentId, question }), 120000);
}

export function deletePdf(documentId) {
  return request("/pdf/delete", json({ document_id: documentId }, "DELETE"), 30000);
}
