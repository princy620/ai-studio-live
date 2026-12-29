# Adhikar

**RTI filing agent:** a plain-language question becomes a print-ready Right to Information (RTI) application that states the statutory 30-day reply deadline.

Built for **Gemini 4 Sprints — Open Innovation / AI for India**.

> **Disclaimer:** Adhikar does not provide legal advice or predict application outcomes. Citizens review and confirm every draft before printing and posting.

---

## Overview

1. A citizen describes what information they need in plain language (with optional name, phone/email, and postal address).
2. `main.py` runs a Gemini structured-output `Extract` call (`gemini-2.5-flash`, with 503 retry + `gemini-2.5-flash-lite` fallback) to validate RTI intent (`is_valid_rti`) and parse `information_sought`, `period`, and `is_life_or_liberty` in the citizen's language.
3. The backend deterministically runs `identify_authority`, `check_format`, and `draft_application` against `data/authorities.json` and `data/rti_sections.jsonl`. (`tool.py` demonstrates the standalone Gemini function-calling tool declarations.)
4. If `is_valid_rti` is false or no authority matches, the API returns a clarifying prompt instead of guessing.
5. The citizen reviews the formatted letter (including Section 6(1) citation and Section 7(1) statutory 30-day / 48-hour life-or-liberty deadline text; no inline draft editing) and exports a print-ready PDF via `window.print()`. There is no stored 30-day reply clock or deadline tracker.

**Design Rule:** The LLM writes and reasons; the verifier and the database decide what is true. Nothing shown to a citizen carries a section number, fee, or deadline that was not copied from a retrieved corpus chunk.

---

## Current Repository Structure

```text
ADHIKAR_PROJECT/
├── data/
│   ├── authorities.json       # Curated directory of public authorities & PIO addresses
│   └── rti_sections.jsonl     # RTI Act, 2005 sections (Sections 6, 7, 19)
├── main.py                    # FastAPI app + HTML/JS frontend + Gemini Extract & tool calls
├── make_corpus.py             # Generates data/rti_sections.jsonl
├── tool.py                    # Standalone Gemini function-calling prototype
├── ARCHITECTURE.md            # 1-page architecture overview
├── TESTS.md                   # 10-question pre-demo test checklist
├── requirements.txt           # Python dependencies
└── README.md
```

---

## Quickstart

### Prerequisites

- Python 3.12+
- A Gemini API key (`GEMINI_API_KEY`)

### Setup

```bash
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Set your Gemini API key:

```powershell
# PowerShell
$env:GEMINI_API_KEY="your-api-key"
```

```bash
# Bash
export GEMINI_API_KEY="your-api-key"
```

### Run the Agent Prototype

```bash
python tool.py
```

To regenerate `data/rti_sections.jsonl` from `make_corpus.py`:

```bash
python make_corpus.py
```

---

## Architecture & Current Stack

| Layer | Choice | Status / Purpose |
|---|---|---|
| **Model** | Gemini API (`gemini-2.5-flash` + `gemini-2.5-flash-lite` fallback) | Structured output `Extract` in `main.py`; function-calling tool declarations in `tool.py` |
| **Backend** | Python 3.12 + FastAPI | `GET /` and `POST /ask` |
| **Knowledge Base** | `data/rti_sections.jsonl` + `data/authorities.json` | Grounded RTI Act text & 10-authority PIO directory |
| **Frontend** | Single HTML page + vanilla JS | Question + optional applicant fields → Review → Print / Save PDF (no inline draft editing) |
| **Hosting** | Local `uvicorn` (Cloud Run pending billing) | Demoed locally; no stored 30-day reply clock, Firestore, or Cloud Scheduler |

### Agent Tools

- `identify_authority` — Matches the citizen's question to candidate public authorities and PIO addresses.
- `check_format` — Reads reply period, urgent (48-hour life/liberty) period, required fields, and Section 7(1) citation from `rti_sections.jsonl`.
- `draft_application` — Produces the structured RTI application addressed to the PIO with Section 6(1) citation.
- `draft_first_appeal` *(planned)* — Drafts a first appeal under Section 19 when `appeal_due` passes with no reply.

---

## Cloud Run Deployment (Planned)

```bash
gcloud run deploy adhikar \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --min-instances=1 \
  --set-env-vars GEMINI_API_KEY=...,CRON_SECRET=...
```
