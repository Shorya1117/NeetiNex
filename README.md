# NeetiNex
### AI-Powered Government Scheme Assistant (Rajasthan Jan Soochna + Central schemes)

NeetiNex helps citizens (a) **ask questions** about government schemes and (b) **find the schemes they
may qualify for** by simply describing themselves ("I am in class 8, father's income 1 lakh, which
scholarship?"). It also lets users **chat with their own PDF**. Hindi, Hinglish and English work.

## What is implemented

| Feature | How it works |
|---|---|
| **Scheme Q&A** | Question -> Chroma vector search -> cross-encoder reranker -> Groq LLM answers *only* from the retrieved scheme text, with the official source URL. |
| **Scheme discovery (eligibility)** | The message is turned into a profile (LLM + regex fallback; the LLM never decides eligibility). A **deterministic rule engine** checks each scheme (no `eval`, three-valued logic, `UNKNOWN != FAIL`) and the chat shows a comparison table: scheme, your matching conditions, other conditions, where to apply, documents, official source. |
| **Chat with PDF** | Upload a PDF (digital or scanned). Text is extracted page by page; scanned pages go through Tesseract OCR (Hindi + English, with a second English pass that repairs misread digits). Temporary in-memory FAISS index, never mixed with the government knowledge base. Answers cite PDF pages. |
| **Voice** | Mic (speech-to-text, Hindi/English) and a "Listen" button on every reply (text-to-speech). |
| **Frontend** | React + Tailwind, glassmorphism UI, ChatGPT-style pinned input box. |

### Honest limitations
* The eligibility rules are **extracted automatically** from scheme text and are all marked
  *unverified*. Most schemes also have conditions that cannot be auto-checked (marks, registration,
  exceptions), so results are shown as **Likely - verify / Need more info / Check manually**, never as a
  guaranteed "eligible". Always confirm on the official page.
* The knowledge base has eligibility, documents and application process only (no benefit amounts).
* OCR is never 100% accurate; check important numbers in the original PDF.
* Reranking is used; BM25/hybrid retrieval is not implemented yet.

## Project structure
```
backend/
  api/main.py                     FastAPI app (/chat, /pdf/*, /health) + api/routers/eligibility.py (/api/eligibility/*)
  rag/                            rag_chain, retriever, reranker, scheme_matcher, pdf_rag (temporary PDF RAG + OCR), embed_chunks
  services/eligibility/           rule engine, profile extraction, scheme finder, comparison table
  ingestion/                      crawl -> extract -> validate -> clean -> dedupe -> chunk, and eligibility_structuring/
  data/eligibility/               eligibility_dataset.json (+ reports, verified_overrides.json)
  tests/eligibility/              pytest suite
frontend/                         React + Vite + Tailwind app
```

## Setup and run (Windows PowerShell)

**1. Backend** (run everything from the project root, not from inside `backend`)
```powershell
cd D:\Sem7\Major\NeetiNex
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
# .env in the project root:  GROQ_API_KEY=your_key
uvicorn backend.api.main:app --reload          # http://127.0.0.1:8000/docs
```
For PDF OCR install the [Tesseract](https://github.com/UB-Mannheim/tesseract/wiki) program with the
**Hindi** language data and make sure `tesseract` is on PATH.

**2. Frontend**
```powershell
cd frontend
npm install
npm run dev                                    # http://localhost:5173
```

**Voice notes:** the mic (speech-to-text) and the speaker button (text-to-speech) use the browser's built-in
Web Speech API: best in **Chrome or Edge**, works on `localhost`, needs internet for mic recognition. The
"हिं / EN" switch in the input box chooses the language you speak. For Hindi read-aloud, a Hindi voice must be
installed in Windows (Settings > Time & language > Speech).

**3. Tests**
```powershell
python -m pytest -q
```

## Building the data (only when you change the data)
```powershell
cd D:\Sem7\Major\NeetiNex\backend
python ingestion\extraction\extract_html.py
python ingestion\validation\validate_eligibility.py
python ingestion\cleaning\clean_text.py
python ingestion\deduplication\deduplicate.py
python ingestion\chunking\chunk_eligibility.py
python rag\embed_chunks.py                     # builds the Chroma vector store
cd ..
python -m backend.ingestion.eligibility_structuring.build_eligibility_dataset   # eligibility dataset from Chroma, one command
```
Raw/processed data and the vector store are not stored in Git (see `.gitignore`).

## API summary
| Endpoint | Purpose |
|---|---|
| `POST /chat` | `{message, profile?, topics?}` -> RAG answer, or an eligibility comparison table |
| `POST /pdf/upload`, `POST /pdf/chat`, `DELETE /pdf/delete` | temporary PDF chat |
| `GET /api/eligibility/schemes`, `GET /{id}/criteria`, `POST /check`, `/check-multiple`, `/missing-information` | rule-engine API |
| `GET /health` | status |

## Principles
Official sources first; the LLM explains but never decides eligibility; uncertain text is never turned
into a final rule automatically; uploaded PDFs stay separate from the permanent knowledge base.

Academic project. See `LICENSE`.
