# Phase 1 — Research Audit (`Adhikar`)

Read-only audit of `main.py`, `tool.py`, `make_corpus.py`, `data/authorities.json`, `data/rti_sections.jsonl`, `README.md`, `ARCHITECTURE.md`, `TESTS.md`, and `requirements.txt`.

---

## 1. Fallback to `authorities[0]` (GHMC) on No-Match

`auth[0]` in `data/authorities.json` (lines 2–7) is **Greater Hyderabad Municipal Corporation (GHMC)**.

- **`main.py:80`** — In `POST /ask` (`ask()`):
  ```python
  cands = identify_authority(q)
  top = cands[0] if cands else auth[0]
  ```
  When `identify_authority(q)` returns `[]` (no keyword/word match), `ask()` silently falls back to `auth[0]` (GHMC).
- **`main.py:36`** — Inside `check_format(authority_name)`:
  ```python
  match = next((a for a in auth if a["authority"].lower() == authority_name.lower()), auth[0])
  ```
  Falls back to `auth[0]` if `authority_name` is not an exact case-insensitive match.
- **`main.py:50`** — Inside `draft_application(authority_name, information_sought, period)`:
  ```python
  match = next((a for a in auth if a["authority"].lower() == authority_name.lower()), auth[0])
  ```
  Falls back to `auth[0]` if `authority_name` is not an exact case-insensitive match.
- **`tool.py:33` & `tool.py:47`** — Identical `auth[0]` fallbacks in `check_format` (`tool.py:33`) and `draft_application` (`tool.py:47`). (`identify_authority` in `main.py:18-31` and `tool.py:11-28` itself returns `[]` on no-match.)

---

## 2. JSON Returned by `check_format` & `draft_application` vs. HTML Frontend Rendering

### `check_format` (`main.py:34-45`, `tool.py:31-42`)
Returns:
```json
{
  "authority": "string",
  "pio_designation": "string",
  "reply_period": "thirty days | null",
  "urgent_period": "48 hours (life or liberty) | null",
  "required_fields": ["applicant name", "address", "information sought", "period"],
  "citation": {
    "section": "7(1)",
    "quote": "<first 200 chars of sec['7']>"
  }
}
```

### `draft_application` (`main.py:48-58`)
Returns:
```json
{
  "to": "The Public Information Officer, <authority>",
  "pio_address": "string",
  "subject": "Application under the Right to Information Act, 2005",
  "information_sought": "string",
  "period": "string",
  "citation": {
    "section": "6(1)",
    "quote": "<first 200 chars of sec['6']>"
  }
}
```
*(Note: `tool.py:49-50` also includes `"applicant_name": "[Your Name]"` and `"applicant_address": "[Your Address]"`, which are omitted in `main.py:48-58`.)*

### `/ask` Response (`main.py:89-99`)
`ask()` attaches `fmt["reply_period"]` (`main.py:90`) and `fmt["urgent_period"]` (`main.py:91`) onto `draft`, then returns:
```json
{
  "draft": { ... },
  "answer": "<Gemini chat text>"
}
```

### What `PAGE` (`main.py:102-149`) Actually Renders
In `ask()` JS (`main.py:134-144`):
- `main.py:135`: `const d = (await r.json()).draft;` — `answer` is **discarded**.
- `main.py:136`: `d.to` → `#to`
- `main.py:137`: `d.pio_address` → `#addr`
- `main.py:138`: `d.subject` → `#subj`
- `main.py:139`: `d.period` → `#period`
- `main.py:140`: `'Citation: Section ' + d.citation.section + ' - quoted from the RTI Act text'` → `#cite` (`d.citation.quote` is **not** rendered)
- `main.py:141`: `d.reply_period || 'thirty days'` → `#rp`
- `main.py:143`: `d.information_sought.split('; ')` → `<li>` elements in `#items`

**Gaps in UI rendering:**
- **`urgent_period` (48-hour life-or-liberty deadline) is never rendered** in `PAGE` (`main.py:116-145`), even though `main.py:91` populates `draft["urgent_period"]`.
- **`d.citation.quote`** is never rendered (`main.py:140` prints static text instead of the quote).
- **`applicant_name` / `applicant_address`** (`required_fields` from `check_format`) are not in `main.py`'s `draft_application` or `PAGE`.

---

## 3. How `Extract` Handles Non-English (Hindi) Queries

- **Schema (`main.py:71-73`):**
  ```python
  class Extract(BaseModel):
      information_sought: list[str]
      period: str
  ```
- **Call (`main.py:83-87`):**
  ```python
  r = client.models.generate_content(
      model=MODEL,
      contents=f"Extract the RTI request details from this citizen question: {q}",
      config=types.GenerateContentConfig(response_mime_type="application/json", response_schema=Extract),
  )
  ```
- **Behavior & Issues:**
  1. There is no `language` field in `Extract` (`main.py:71-73`) and no instruction in `contents` (`main.py:85`) telling the model to preserve the user's language; Gemini may translate Hindi into English or mix languages.
  2. Even if `Extract` returns Hindi text, `identify_authority` (`main.py:18-31`) only checks lowercase ASCII English words/keywords, so a Hindi query (e.g., ration card / road) scores `0` and falls back to `auth[0]` (GHMC) at `main.py:80`.
  3. `draft_application` (`main.py:51-58`) and `PAGE` (`main.py:118-124`) hardcode English labels (`The Public Information Officer`, `Subject:`, `Information sought:`, `Period:`, `Reply due within ... Fee as prescribed by the rules.`).

---

## 4. Keyword Rules Currently Inside `identify_authority`

Identical in `main.py:18-31` and `tool.py:11-28`:

1. **Authority name word match (`main.py:23`, `tool.py:16-18`):**
   - Adds `+1` for each whitespace-delimited word `w` in `a["authority"].lower().split()` found as a substring in `q` (`question.lower()`).
2. **Municipal (`main.py:24-25`, `tool.py:19-20`):**
   - Keywords: `["road", "garbage", "ward", "municipal"]` + `"municipal" in a["authority"].lower()` → `+3` (GHMC).
3. **Water (`main.py:26-27`, `tool.py:21-22`):**
   - Keywords: `["water", "supply"]` + `"water" in a["authority"].lower()` → `+3` (HMWSSB).
4. **School (`main.py:28-29`, `tool.py:23-24`):**
   - Keywords: `["school", "education"]` + `"school" in a["authority"].lower()` → `+3` (Directorate of School Education, Telangana).

**Authorities with zero custom keyword rules:** District Collectorate, TGSPDCL (electricity/power), Commissioner of Police, DMHO (medical/health), Civil Supplies (ration/PDS), Panchayat Raj & Rural Development, and Income Tax Department.

---

## 5. Doc Claims vs. Actual Code Mismatches

| Claim in Docs | Where Claimed | Actual Code Reality |
|---|---|---|
| 30-day reply clock / Firestore persistence / `/confirm/{id}`, `/application/{id}`, `/cron/deadlines`, `draft_first_appeal` | `README.md:3,16-17,74,78,86`; `ARCHITECTURE.md:3` | Not implemented. `main.py` only has `POST /ask` (`main.py:76`) and `GET /` (`main.py:152`). No Firestore client or scheduler code exists. |
| Citizen "reviews, edits, and prints" / confirms draft before export | `ARCHITECTURE.md:7`; `README.md:16` | `PAGE` (`main.py:116-145`) renders read-only text (`<h3>`, `<p>`, `<ul>`, `<span>`). There are no edit inputs and no confirm step—only `Print / Save PDF`. |
| Model-driven Gemini function calling produces the returned draft | `ARCHITECTURE.md:7,11-14` | `main.py:79-91` runs `identify_authority`, `check_format`, `Extract`, and `draft_application` **deterministically in Python** to build `draft`. `main.py:93-98` runs a separate Gemini tool-calling chat for `answer`, which `PAGE` (`main.py:135`) completely ignores. |
| Deterministic verifier checks section numbers, fees, and deadlines | `README.md:15,19` | No verifier exists in `main.py` or `tool.py`. |
| Vague questions ask for clarification; no-match queries report no matching authority | `TESTS.md:31-38,45-47` | `main.py:80` forces `top = cands[0] if cands else auth[0]`, so vague and out-of-directory queries silently produce a GHMC draft. |
| Life-or-liberty queries show the 48-hour deadline | `TESTS.md:40-43`; `README.md:84` | `main.py:91` sets `draft["urgent_period"]`, but `PAGE` (`main.py:122,140`) never renders `urgent_period`. |
| Hindi query maps to Civil Supplies and drafts in Hindi | `TESTS.md:49-52` | `identify_authority` (`main.py:18-31`) has no Hindi/Civil Supplies rules (falls back to GHMC at `main.py:80`), `Extract` (`main.py:71-87`) has no language rule, and `PAGE` (`main.py:118-124`) hardcodes English. |
| Repository structure list | `README.md:25-33` | Lists `data/*`, `make_corpus.py`, `tool.py`, `requirements.txt`, `README.md`, but omits `main.py`, `ARCHITECTURE.md`, and `TESTS.md`. |
