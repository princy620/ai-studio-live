# Phase 2 — Minimal Implementation Plan (`Adhikar`)

Strictly scoped to 5 demo-safe fixes based on `research.md`. No database, cron jobs, or new dependencies will be added, and existing behavior for Tests 1–5 will be preserved.

## Planned Fixes

1. **Fix 1 — No-match clarification (`main.py`)**
   - In `POST /ask` (`main.py:80`), instead of falling back to `top = cands[0] if cands else auth[0]`, return a clarification payload (`{"draft": None, "clarification": "..."}`) when `identify_authority(q)` returns `[]` and skip drafting.
   - Update `PAGE` JS (`main.py:134-145`) to display `clarification` (and hide `#out`) when `draft` is `null`.
   - Fixes Tests 6, 7, and 9.

2. **Fix 2 — 48-hour urgent deadline in UI (`main.py`)**
   - Add an `urgent` indicator / line in `PAGE` (`main.py:122-123`) and render `d.urgent_period` when `d.urgent_period` is present and the question concerns life or liberty (or show `urgent_period` notice in the UI).
   - Fixes Test 8.

3. **Fix 3 — Hindi / multilingual support (`main.py`)**
   - Update the `Extract` `generate_content` prompt (`main.py:85`) to instruct Gemini to write `information_sought` and `period` in the same language as the user's question.
   - Fixes Test 10.

4. **Fix 4 — Missing keywords for Civil Supplies (`main.py`, `tool.py`)**
   - Add `["ration", "pds", "civil supplies", "राशन", "खाद्य"]` mapped to `"civil supplies"` in `identify_authority` (`main.py:29`, `tool.py:25`) with score `+3`.
   - Fixes Test 10.

5. **Fix 5 — Doc alignment (`ARCHITECTURE.md`, `README.md`)**
   - In `ARCHITECTURE.md`: change `"initiates a 30-day statutory reply clock"` to `"states the statutory 30-day reply deadline"`, remove `"edits"` from the UI description, and accurately describe deterministic Python tool execution (`identify_authority`, `check_format`, `draft_application`) plus the `Extract` structured-output call.
   - In `README.md`: align overview/table wording to match the current demo implementation and repository structure.

---

## Out of Scope for Current Demo

- **Cloud Run deployment** (blocked on billing)
- **Real 30-day reply clock** (Firestore persistence, `/confirm/{id}`, `/cron/deadlines`, `draft_first_appeal`)
- **UI editing & confirmation workflow** (inline draft editing before print)
