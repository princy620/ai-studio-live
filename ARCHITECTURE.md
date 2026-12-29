# Adhikar — Architecture Overview

Adhikar converts a citizen's plain-language question into a print-ready Right to Information (RTI) application addressed to the appropriate Public Information Officer. It outputs a formatted document for printing and states the statutory 30-day reply deadline.

## Request Flow

A user submits a question and optional applicant details (name, phone/email, address) through a single-page HTML/JS frontend. The browser sends a `POST /ask` request to a FastAPI backend (`main.py`). FastAPI first invokes the Google Gemini API (`gemini-2.5-flash`, with a 1.5s retry and `gemini-2.5-flash-lite` fallback on `503`) using a structured-output `Extract` schema to validate RTI intent (`is_valid_rti`) and parse `information_sought`, `period`, and `is_life_or_liberty` in the user's language. FastAPI then deterministically runs `identify_authority(question)`, `check_format(authority_name)`, and `draft_application(...)` against `data/authorities.json` and `data/rti_sections.jsonl`. If `is_valid_rti` is false or no authority matches, FastAPI returns a clarifying prompt without drafting. Otherwise, FastAPI returns the grounded draft to the browser, where the citizen reviews the letter (no inline draft editing) and prints/saves PDF via `window.print()`. (`tool.py` also demonstrates the standalone Gemini function-calling tool declarations.)

## Agent Tools

1. `identify_authority(question)`: Matches the citizen's query against `data/authorities.json` using stop-word filtering and whole-word/Hindi keyword rules, returning up to three candidate authorities with their level, PIO designation, and official postal address.
2. `check_format(authority_name)`: Reads `data/rti_sections.jsonl` to extract the statutory reply period (30 days), the urgent life-or-liberty period (48 hours), required application fields, and a verbatim Section 7(1) quote.
3. `draft_application(authority_name, information_sought, period, ...)`: Assembles the final structured application object (`to`, `pio_address`, `subject`, `information_sought`, `period`, applicant fields, and a Section 6(1) citation).

## Grounding

All legal citations, reply timelines, and PIO addresses are grounded strictly in `data/rti_sections.jsonl` and `data/authorities.json` via deterministic Python tool calls. There is no stored 30-day reply clock or deadline tracker—only the statutory deadline text is displayed on the application.

## Out of Scope

Direct online portal submission, payment processing, Aadhaar/e-sign integration, user authentication, Cloud Run deployment (pending billing), a stored 30-day reply clock or deadline tracker (Firestore/Cloud Scheduler), inline UI draft editing, and legal advice or outcome prediction are out of scope for the current demo.
