# Implementation Progress

| ID | Task | File | Status | Test Result | Notes |
|---|---|---|---|---|---|
| 1 | No-match clarification | `main.py` | Done | PASS (T6, T7, T9) | `ask()` returns `clarification` when `identify_authority` returns `[]` and skips drafting. |
| 2 | 48-hour urgent deadline in UI | `main.py` | Done | PASS (T8 UI + `check_format`) | `#urg` badge renders only on life-or-liberty queries (`48 hours (life or liberty)`). |
| 3 | Hindi / multilingual `Extract` prompt | `main.py` | Done | Verified (prompt updated) | `Extract` prompt instructs Gemini not to translate `information_sought` and `period`; live API call not run (sandbox offline). |
| 4 | Civil Supplies keywords in `identify_authority` | `main.py`, `tool.py` | Done | PASS (T10 routes to Civil Supplies) | Added `["ration", "pds", "civil supplies", "राशन", "खाद्य"]` (+3). |
| 5 | Doc alignment | `ARCHITECTURE.md`, `README.md` | Done | PASS | Updated 30-day deadline wording, removed UI editing claim, documented deterministic Python + `Extract` flow and out-of-scope items. |
| 6 | Stop-word & whole-word regex matching in `identify_authority` | `main.py`, `tool.py` | Done | PASS (10/10 local routing + T6/T9 `ask()`) | Filtered stop-words (`and`, `of`, `the`, `for`, `in`, `to`) and `<3` char tokens; used `\b...\b` regex matching. |
| 7 | Applicant details, 429 guard & print-ready UI polish | `main.py` | Done | PASS (`py_compile` + `TestClient` 6/6 + `T1`–`T10`) | Added optional Name, Phone/Email, Address, Date, Signature, card layout, `#clarify` warn box, `#err` banner, `#urg` badge, and `@media print` CSS. |
| 8 | Location/org stop-words in `identify_authority` | `main.py`, `tool.py` | Done | PASS (`py_compile` + Vande Bharat `[]` + `T1`–`T10`) | Filtered city/state/generic org words (`hyderabad`, `telangana`, `corporation`, `board`, etc.) so unrelated queries return `[]` and trigger `#clarify`. |
| 9 | `is_valid_rti`, blank `period`, `503` retry/fallback & doc alignment | `main.py`, `README.md`, `ARCHITECTURE.md` | Done | PASS (`py_compile` + `deep_test.py`) | Added `is_valid_rti` guard, `"Not specified"` period fallback, `503` retry + `flash-lite` fallback, and aligned docs (no stored 30-day clock, no inline editing, Cloud Run pending billing). |
