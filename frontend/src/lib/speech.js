/** Helpers for voice features (browser Web Speech API: no extra packages, no keys). */

export const DEVANAGARI = /[ऀ-ॿ]/;

/** Text -> clean sentences that sound natural when read aloud. */
export function toSpeakable(markdown = "") {
  let t = String(markdown);
  // the "Sources / References" block is not worth reading
  t = t.split(/\n\s*(?:\*\*)?\s*Sources?\s*\/\s*References/i)[0];
  t = t
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/(\*\*|__|\*|_)/g, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/[【\[]\s*(?:Source:?\s*)?PDF\s*(?:page|पृष्ठ|पेज)?\s*\d+\s*[】\]]/gi, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}✅❌❓]/gu, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, ", ");
  return t.trim();
}

/** Split into short chunks: Chrome silently stops long utterances (~15 s). */
export function chunkText(text, max = 180) {
  const sentences = text.match(/[^.!?।]+[.!?।]?/g) || [text];
  const chunks = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > max && cur) { chunks.push(cur.trim()); cur = ""; }
    cur += s;
    while (cur.length > max * 1.6) {            // very long sentence: cut at a space
      const cut = cur.lastIndexOf(" ", max) > 40 ? cur.lastIndexOf(" ", max) : max;
      chunks.push(cur.slice(0, cut).trim());
      cur = cur.slice(cut);
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.filter(Boolean);
}

export function pickVoice(voices, lang) {
  const base = lang.split("-")[0].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ||
    null
  );
}

export const speechInputSupported = () =>
  typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechOutputSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
