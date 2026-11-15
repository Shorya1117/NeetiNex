# NeetiNex
### An AI-Powered Government Scheme Assistance Platform

NeetiNex helps citizens discover and understand **Rajasthan and Central Government schemes** through natural language (English, Hindi, Hinglish).

| Capability | What it does |
|---|---|
| **Scheme Q&A** | Ask about any scheme. Answers come only from retrieved official scheme text, with the official source link. |
| **Scheme Discovery** | Describe yourself ("I am in class 8, father's income 1 lakh, which scholarship?"). A rule-based engine checks schemes and shows a comparison table: matching conditions, other conditions, where to apply, documents, source. |
| **Chat with PDF** | Upload your own PDF (digital or scanned, Hindi/English). Temporary RAG with OCR; answers cite PDF pages. Kept separate from the government knowledge base. |
| **Voice** | Mic for speaking questions, and a speaker button to read answers aloud. |

> The LLM never decides eligibility. Eligibility is decided only by the deterministic rule engine. Always verify on the official source before applying.

## Current Status

| Component | Status |
|---|---|
| Crawling, extraction, validation, cleaning, deduplication, section-aware chunking | Completed |
| Embeddings, Chroma vector store, RAG with cross-encoder reranking | Completed |
| Scheme Q&A | Completed |
| Rule-based eligibility engine + API (`/api/eligibility/*`) | Completed |
| Scheme Discovery (chat -> profile -> comparison table) | Completed |
| PDF upload + temporary RAG + OCR | Completed |
| React + Tailwind frontend (glassmorphism), voice input/output | Completed |
| BM25 / hybrid retrieval | Not implemented (future) |
| Manual verification of extracted eligibility rules | Pending (see Limitations) |

## Architecture

```
Official sources -> Crawl -> Extract -> Validate -> Clean -> Deduplicate -> Section-aware chunks
                                                                              |
                                              Embeddings -> Chroma vector store (permanent knowledge base)

React frontend  ->  FastAPI  ->  /chat
                                   |-- describes a person?  -> Profile extraction (LLM + regex, validated by Pydantic)
                                   |                          -> scheme finder (keywords + semantic) -> RULE ENGINE
                                   |                          -> comparison table (status, matches, documents, source)
                                   '-- otherwise            -> Chroma retrieval -> reranker -> Groq LLM -> answer + source URL
                         ->  /pdf/upload | /pdf/chat | /pdf/delete  -> temporary FAISS index (+ Tesseract OCR)
```

**Rule engine:** operators EQUALS, NOT_EQUALS, GREATER_THAN(_OR_EQUAL), LESS_THAN(_OR_EQUAL), IN, NOT_IN, BETWEEN, CONTAINS, EXISTS; logic AND / OR / NOT with nesting; condition results PASS / FAIL / UNKNOWN / NOT_APPLICABLE; overall result ELIGIBLE / NOT_ELIGIBLE / NEED_MORE_INFORMATION / UNVERIFIED. Missing information is `UNKNOWN`, never `FAIL`. No `eval`.

## Technology Stack

| Area | Technology |
|---|---|
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| RAG | LangChain, ChromaDB, sentence-transformers (embeddings + cross-encoder reranker), Groq LLM |
| PDF | PyMuPDF, Tesseract OCR (Hindi + English), FAISS |
| Frontend | React, Vite, Tailwind CSS, react-markdown, lucide-react, Web Speech API |
| Testing | Pytest (91 tests) |
| Tools | Git, GitHub, VS Code, Node.js, Python virtual environment |

## Project Structure

```
NeetiNex/
├── backend/
│   ├── api/
│   │   ├── main.py                    # FastAPI app: /chat, /pdf/*, /health
│   │   └── routers/eligibility.py     # /api/eligibility/*
│   ├── rag/                           # rag_chain, retriever, reranker, scheme_matcher,
│   │                                  # embed_chunks, pdf_rag (temporary PDF RAG + OCR)
│   ├── services/eligibility/          # rule_engine, rule_evaluator, rule_normalizer, result_aggregator,
│   │                                  # profile_extractor, scheme_finder, comparison_service,
│   │                                  # chat_eligibility_service, explanation_service, dataset_service
│   ├── schemas/eligibility.py         # Pydantic models
│   ├── ingestion/                     # crawling -> extraction -> validation -> cleaning -> dedupe -> chunking
│   │   └── eligibility_structuring/   # builds eligibility dataset from the Chroma store
│   ├── data/
│   │   ├── raw/ , processed/          # Jan Soochna HTML and processed JSON (not in Git)
│   │   ├── vectorstore/               # Chroma store (not in Git)
│   │   └── eligibility/               # eligibility_dataset.json, reports, verified_overrides.json
│   └── tests/eligibility/             # pytest suite
├── frontend/                          # React + Vite + Tailwind
│   ├── src/components/                # chat, table, PDF panel, sources
│   ├── src/hooks/                     # voice input / read-aloud
│   ├── src/lib/                       # API client, CSV export, speech helpers
│   └── src/theme.css                  # all colours (change the theme here)
├── requirements.txt
└── README.md
```

## Knowledge Base

Source: Rajasthan Jan Soochna Portal (official). Sections stored: eligibility, documents required, application process.

| Item | Value |
|---|---|
| Processed scheme records | 192 |
| Exact duplicates | 0 |
| Chunks (700 characters, 100 overlap) | 721 |
| Validation errors | 0 |

Record fields: `scheme_name, scheme_id, department, source_url, eligibility_rules, documents_required, application_process`.

## Setup and Run (Windows PowerShell)

Run all backend commands from the **project root** (not from inside `backend`).

**1. Backend**
```powershell
cd D:\Sem7\Major\NeetiNex
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
# create .env in the project root:
#   GROQ_API_KEY=your_key
uvicorn backend.api.main:app --reload
```
API: http://127.0.0.1:8000  |  Docs: http://127.0.0.1:8000/docs  |  Health: `/health`

For scanned-PDF OCR install [Tesseract](https://github.com/UB-Mannheim/tesseract/wiki) with the **Hindi** language data, and add it to PATH.

**2. Frontend** (new terminal)
```powershell
cd D:\Sem7\Major\NeetiNex\frontend
npm install
npm run dev          # http://localhost:5173
```
If the backend is not on port 8000, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

**3. Tests**
```powershell
python -m pytest -q
```

## Building the Data (only when the data changes)

```powershell
cd D:\Sem7\Major\NeetiNex\backend
python ingestion\extraction\extract_html.py
python ingestion\validation\validate_eligibility.py
python ingestion\cleaning\clean_text.py
python ingestion\deduplication\deduplicate.py
python ingestion\chunking\chunk_eligibility.py
python rag\embed_chunks.py                     # builds the Chroma vector store
cd ..
python -m backend.ingestion.eligibility_structuring.build_eligibility_dataset   # eligibility dataset from Chroma
```
Rules marked verified in `backend/data/eligibility/verified_overrides.json` replace the automatic extraction for that scheme.

## API Summary

| Endpoint | Purpose |
|---|---|
| `POST /chat` | `{message, profile?, topics?}` -> RAG answer, or an eligibility comparison table |
| `POST /pdf/upload`, `POST /pdf/chat`, `DELETE /pdf/delete` | temporary PDF chat |
| `GET /api/eligibility/schemes` | list schemes |
| `GET /api/eligibility/{scheme_id}/criteria` | criteria of one scheme |
| `POST /api/eligibility/check`, `/check-multiple`, `/missing-information` | rule-engine checks |
| `GET /health` | status |

## Example Queries

* `I am in class 8, my father's annual income is 1 lakh, which scholarship can I get?`
* `main ek kisan hu jaipur me, meri income 2 lakh hai, agriculture ki schemes batao`
* `I am a 65 year old widow in Rajasthan, income 60000, which pension scheme can I get?`
* `What documents are required for Astha Card Scheme?`
* Follow-up: `meri category SC hai` (updates the table). The **Reset my details** button clears what was told.

## Limitations (please read)

* Eligibility rules are **extracted automatically** from scheme text and are all marked *unverified*. Many conditions (marks, registration, exceptions) cannot be auto-checked, so results appear as **Likely - verify / Need more info / Check manually**, never as a guaranteed "eligible".
* The knowledge base has eligibility, documents and application process only (no benefit amounts).
* OCR is not 100% accurate on poor scans; confirm important numbers in the original PDF.
* Voice uses the browser Web Speech API: use Chrome or Edge; mic recognition needs internet; Hindi read-aloud needs a Hindi voice installed in the OS.
* Hindi/Hinglish profile understanding is best with the Groq LLM available (a regex fallback exists but is English-focused).
* BM25 / hybrid retrieval is not implemented.

## Data Quality Principles

* Official government sources are primary; source URLs are preserved for every answer.
* Raw and processed data are kept separate; official wording and facts are never silently corrected.
* Uncertain eligibility text is never converted into a final rule automatically.
* Uploaded PDFs never enter the permanent knowledge base.
* The LLM explains and extracts; it never decides eligibility.

## Notes for Contributors

1. Keep raw government data unchanged; test pipeline changes on processed data first.
2. Run validation after extraction changes and deduplication before chunking.
3. Preserve scheme metadata and `source_url`.
4. Run `python -m pytest -q` before every commit.
5. Do not commit uploaded PDFs, `node_modules`, `.env` or the vector store.

## License / Academic Project

NeetiNex is an academic major project developed for educational and research purposes. Verify scheme information against the latest official government source before real-world use.