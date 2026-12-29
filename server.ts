import express, { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

interface Authority {
  authority: string;
  level: string;
  pio_designation: string;
  address: string;
}

interface RtiSection {
  section_no: string;
  heading: string;
  text: string;
}

interface ExtractResult {
  is_valid_rti: boolean;
  information_sought: string[];
  period: string;
  is_life_or_liberty: boolean;
}

interface AskRequestBody {
  question?: unknown;
  applicant_name?: unknown;
  address?: unknown;
  city?: unknown;
  pincode?: unknown;
  ward?: unknown;
  language?: unknown;
  applicant_address?: unknown;
  applicant_contact?: unknown;
}

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const baseDir = fs.existsSync(path.join(currentDir, "data", "authorities.json"))
  ? currentDir
  : process.cwd();

const authorities: Authority[] = JSON.parse(
  fs.readFileSync(path.join(baseDir, "data", "authorities.json"), "utf-8"),
);

const sectionRows: RtiSection[] = fs
  .readFileSync(path.join(baseDir, "data", "rti_sections.jsonl"), "utf-8")
  .split(/\r?\n/)
  .filter((line) => line.trim().length > 0)
  .map((line) => JSON.parse(line) as RtiSection);

const sections: Record<string, string> = Object.fromEntries(
  sectionRows.map((row) => [row.section_no, row.text]),
);

const MODEL = process.env.MODEL || "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";
const PORT = Number(process.env.PORT) || 3000;

const URGENT_WORDS = [
  "life",
  "liberty",
  "arrest",
  "detained",
  "custody",
  "जीवन",
  "स्वतंत्रता",
  "गिरफ्तार",
  "ప్రాణం",
  "ప్రాణ",
  "స్వేచ్ఛ",
  "అరెస్టు",
  "నిర్బంధం",
  "కస్టడీ",
  "pranam",
  "nirbandham",
];

const STOP_WORDS = new Set([
  "and",
  "of",
  "the",
  "for",
  "in",
  "to",
  "hyderabad",
  "telangana",
  "state",
  "department",
  "corporation",
  "board",
  "commissioner",
  "directorate",
  "greater",
  "metropolitan",
  "south",
  "southern",
  "north",
  "office",
  "government",
  "authority",
]);

const AUTHORITY_RULES: Array<[string, string[], number]> = [
  [
    "panchayat",
    ["panchayat", "gram", "village", "rural", "sarpanch", "mandal", "పంచాయతీ", "గ్రామం", "గ్రామ", "సర్పంచ్", "మండలం"],
    5,
  ],
  [
    "municipal",
    [
      "road",
      "garbage",
      "municipal",
      "drainage",
      "streetlight",
      "ghmc",
      "roddu",
      "roddulu",
      "సड़क",
      "सड़कों",
      "రోడ్డు",
      "రోడ్ల",
      "మున్సిపల్",
      "చెత్త",
      "డ్రైనేజీ",
      "వీధిదీపం",
    ],
    3,
  ],
  ["municipal", ["ward", "वार्ड", "వార్డు", "వార్డ్"], 1],
  [
    "water",
    ["water", "supply", "sewerage", "borewell", "neellu", "neeru", "manchineeru", "నీరు", "నీటి", "తాగునీరు", "మంచినీరు", "బోర్", "సీవరేజీ"],
    3,
  ],
  [
    "school",
    [
      "school",
      "education",
      "teacher",
      "student",
      "mid-day meal",
      "midday meal",
      "mdms",
      "school records",
      "pathashala",
      "स्कूल",
      "विद्यालय",
      "शिक्षा",
      "मिड-डे मील",
      "పాఠశాల",
      "స్కూల్",
      "విద్య",
      "ఉపాధ్యాయ",
      "టీచర్",
      "విద్యార్థి",
      "మధ్యాహ్న భోజనం",
      "మధ్యాహ్న భోజన",
    ],
    3,
  ],
  [
    "civil supplies",
    [
      "ration",
      "pds",
      "fair price shop",
      "civil supplies",
      "reshan",
      "biyyam",
      "राशन",
      "खाद्य",
      "రేషన్",
      "ధాన్యం",
      "పౌరసరఫరా",
      "బియ్యం",
    ],
    3,
  ],
  [
    "power",
    ["electricity", "power", "current", "feeder", "transformer", "meter", "outage", "vidyut", "karent", "విద్యుత్", "కరెంట్", "ట్రాన్స్‌ఫార్మర్", "మీటర్", "ఫీడర్"],
    3,
  ],
  [
    "police",
    ["police", "fir", "complaint", "arrest", "detained", "custody", "challan", "పోలీస్", "పోలీసు", "ఫిర్యాదు", "ఎఫ్‌ఐఆర్", "అరెస్టు", "నిర్బంధం"],
    3,
  ],
  [
    "medical",
    ["hospital", "clinic", "health", "medical", "doctor", "phc", "dmho", "ఆసుపత్రి", "ఆస్పత్రి", "హాస్పిటల్", "వైద్య", "డాక్టర్", "ఆరోగ్య", "మందుల"],
    3,
  ],
  [
    "collectorate",
    [
      "collector",
      "collectorate",
      "revenue",
      "mutation",
      "land record",
      "caste certificate",
      "tehsil",
      "bhoomi",
      "కలెక్టర్",
      "కలెక్టరేట్",
      "రెవెన్యూ",
      "భూమి",
      "పట్టా",
      "తహశీల్దార్",
    ],
    3,
  ],
  ["income tax", ["income tax", "pan", "itr", "tds", "tax refund", "assessment", "ఆదాయపు పన్ను", "ఇన్‌కమ్ ట్యాక్స్", "ట్యాక్స్"], 3],
];

const EXTRACT_SCHEMA = {
  type: "object",
  properties: {
    is_valid_rti: {
      type: "boolean",
      description: "Whether the citizen query is a valid RTI request for government records.",
    },
    information_sought: {
      type: "array",
      items: { type: "string" },
      description: "Specific items of information requested, in the same language as the query.",
    },
    period: {
      type: "string",
      description: "Time period mentioned in the query, in the same language as the query.",
    },
    is_life_or_liberty: {
      type: "boolean",
      description: "True only if the request concerns immediate life or personal liberty.",
    },
  },
  required: ["is_valid_rti", "information_sought", "period", "is_life_or_liberty"],
} as const;

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return aiClient;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isAscii(value: string): boolean {
  return /^[\x00-\x7F]*$/.test(value);
}

function matchesKeyword(query: string, keyword: string): boolean {
  if (!isAscii(keyword)) {
    return query.includes(keyword);
  }
  return new RegExp(`\\b${escapeRegex(keyword)}(?:es|s)?\\b`).test(query);
}

function identifyAuthority(question: string): Authority[] {
  const q = question.toLowerCase();
  const hits: Array<{ score: number; authority: Authority }> = [];

  for (const authority of authorities) {
    const nameLower = authority.authority.toLowerCase();
    const words = (nameLower.match(/[a-z]{3,}/g) ?? []).filter((w) => !STOP_WORDS.has(w));
    let score = words.reduce((total, word) => total + (matchesKeyword(q, word) ? 1 : 0), 0);

    for (const [target, keywords, weight] of AUTHORITY_RULES) {
      if (nameLower.includes(target) && keywords.some((kw) => matchesKeyword(q, kw))) {
        score += weight;
      }
    }

    if (score > 0) {
      hits.push({ score, authority });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, 3).map((hit) => hit.authority);
}

function checkFormat(authorityName: string) {
  const match =
    authorities.find((a) => a.authority.toLowerCase() === authorityName.toLowerCase()) ??
    authorities[0];
  const s7 = sections["7"] ?? "";
  const m = s7.match(/within ([a-z-]+) days/);

  return {
    authority: match.authority,
    pio_designation: match.pio_designation,
    reply_period: m ? `${m[1]} days` : null,
    urgent_period: s7.includes("forty-eight hours") ? "48 hours (life or liberty)" : null,
    required_fields: ["applicant name", "address", "information sought", "period"],
    citation: { section: "7(1)", quote: s7.slice(0, 200) },
  };
}

function draftApplication(
  authorityName: string,
  informationSought: string,
  period: string,
  applicantName = "",
  applicantAddress = "",
  applicantContact = "",
) {
  const match =
    authorities.find((a) => a.authority.toLowerCase() === authorityName.toLowerCase()) ??
    authorities[0];
  const s6 = sections["6"] ?? "";

  return {
    applicant_name: applicantName.trim() || "[Your Full Name]",
    applicant_address: applicantAddress.trim() || "[Your Postal Address / City]",
    applicant_contact: applicantContact.trim() || "[Phone / Email (optional)]",
    to: `The Public Information Officer, ${match.authority}`,
    pio_address: match.address,
    subject: "Application under the Right to Information Act, 2005",
    information_sought: informationSought,
    period,
    citation: { section: "6(1)", quote: s6.slice(0, 200) },
  };
}

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null) {
    const rec = error as { status?: unknown; code?: unknown };
    if (typeof rec.status === "number") return rec.status;
    if (typeof rec.code === "number") return rec.code;
  }
  return undefined;
}

function isServerBusyError(error: unknown): boolean {
  const status = getErrorStatus(error);
  const message = error instanceof Error ? error.message : String(error);
  return (
    status === 503 ||
    status === 500 ||
    status === 504 ||
    message.includes("UNAVAILABLE") ||
    message.includes("503")
  );
}

function isRateLimitError(error: unknown): boolean {
  const status = getErrorStatus(error);
  const message = error instanceof Error ? error.message : String(error);
  return status === 429 || message.includes("RESOURCE_EXHAUSTED") || message.includes("429");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseExtractResult(rawText: string | undefined): ExtractResult {
  if (!rawText) {
    throw new Error("Empty structured response from Gemini.");
  }
  const parsed = JSON.parse(rawText.trim()) as Partial<ExtractResult>;
  return {
    is_valid_rti: typeof parsed.is_valid_rti === "boolean" ? parsed.is_valid_rti : true,
    information_sought: Array.isArray(parsed.information_sought)
      ? parsed.information_sought.map((item) => String(item)).filter(Boolean)
      : [],
    period: typeof parsed.period === "string" ? parsed.period : "",
    is_life_or_liberty: Boolean(parsed.is_life_or_liberty),
  };
}

function normalizeLanguage(value: unknown): "en" | "hi" | "te" | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toLowerCase();
  if (code === "en" || code === "hi" || code === "te") return code;
  return null;
}

async function extractWithRetry(
  question: string,
  ward = "",
  language: "en" | "hi" | "te" | null = null,
): Promise<ExtractResult> {
  const ai = getAiClient();
  const cleanWard = ward.trim();
  const now = new Date();
  const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const formatFy = (start: number) => `${start}-${String(start + 1).slice(-2)}`;
  const currentFy = formatFy(fyStartYear);
  const lastFy = formatFy(fyStartYear - 1);

  const locationRule = cleanWard
    ? `2. Replace vague location references like "my ward", "my area", "my locality", "మా వార్డ్", or "ma ward" (and any "[Ward No.]" placeholder) with "${cleanWard}" in information_sought.\n`
    : '2. Replace vague location references like "my ward", "my area", "my locality", "మా వార్డ్", or "ma ward" with clear placeholders such as "[Ward No.]" or "[Area / Locality]" instead of keeping vague phrasing.\n';

  const languageHint = language
    ? ` (If the question is mixed-language or ambiguous, prefer ${language === "te" ? "Telugu script" : language === "hi" ? "Hindi" : "English"}.)`
    : "";

  const languageRule =
    `6. Write information_sought and period in the SAME language as the citizen question (English -> English, Hindi -> Hindi/Devanagari, Telugu -> Telugu script; if the question is in transliterated Telugu, write in clear formal Telugu script). Do not translate into a different language. Keep statutory references like RTI Act 2005, Section 6(1), Section 7(1), GHMC, or PDS accurate.${languageHint}\n`;

  const privacyRule =
    "8. Never include the applicant's phone number, mobile number, or email address in information_sought.\n\n";

  const prompt =
    "Extract the RTI request details from the citizen question below following these rules:\n" +
    `1. Convert relative time words into Indian financial years (April–March): "this year" -> "financial year ${currentFy}", "last year" -> "financial year ${lastFy}" (use equivalent Hindi/Telugu phrasing when writing in Hindi or Telugu). Keep explicit dates/periods as given.\n` +
    locationRule +
    "3. When the request is valid, write information_sought as a list of 3-4 specific, concise items worded formally the way an RTI Public Information Officer would read them (requesting concrete records, figures, copies, dates, or action-taken status).\n" +
    "4. If the question is too vague to tell what record is wanted, is a casual greeting, nonsense, or general-knowledge trivia (e.g., 'hello tell me how many road are there', 'what is the color of road in telangana', 'what is machine learning', 'train timings'), set is_valid_rti=false and return exactly one item in information_sought asking specifically for the missing detail (such as which department, ward/locality, record, or timeframe is needed).\n" +
    "5. Set is_valid_rti=true for real requests for government records, budgets, contracts, work status, FIR/arrest memos, ration distribution, or public service details (including English, Hindi, Telugu script, and transliterated Telugu queries).\n" +
    languageRule +
    "7. Set is_life_or_liberty=true only if the request concerns immediate life or personal liberty.\n" +
    privacyRule +
    `Citizen question: ${question}` +
    (cleanWard ? `\nWard / area provided by applicant: ${cleanWard}` : "");

  const attempts: Array<{ model: string; waitMs: number | null }> = [
    { model: MODEL, waitMs: 1200 },
    { model: FALLBACK_MODEL, waitMs: 800 },
    { model: FALLBACK_MODEL, waitMs: null },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: EXTRACT_SCHEMA,
        },
      });
      const parsed = parseExtractResult(response.text);
      if (cleanWard) {
        parsed.information_sought = parsed.information_sought.map((item) =>
          item.replace(/\[Ward\s*(?:No\.?|Number|\/\s*Area)\]|\[Area\s*\/\s*Locality\]/gi, cleanWard),
        );
      }
      return parsed;
    } catch (error) {
      lastError = error;
      if (!isServerBusyError(error) || attempt.waitMs === null) {
        throw error;
      }
      if (attempt.waitMs > 0) {
        await sleep(attempt.waitMs);
      }
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: "64kb" }));

const publicDir = path.join(baseDir, "public");
app.use(express.static(publicDir));

app.post("/ask", async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as AskRequestBody;
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const applicantName = typeof body.applicant_name === "string" ? body.applicant_name.trim() : "";
  const addressLine = typeof body.address === "string" ? body.address.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const pincode = typeof body.pincode === "string" ? body.pincode.trim() : "";
  const ward = typeof body.ward === "string" ? body.ward.trim() : "";
  const language = normalizeLanguage(body.language);
  // Phone/email is kept strictly client-side and never sent to Gemini.

  const missingFields: string[] = [];
  if (!applicantName) missingFields.push("Applicant Name");
  if (!addressLine) missingFields.push("Address (house/street)");
  if (!city) missingFields.push("City");
  if (!pincode) missingFields.push("Pincode");

  if (missingFields.length > 0) {
    res.status(400).json({
      draft: null,
      clarification: `Please fill in the required fields: ${missingFields.join(", ")}.`,
    });
    return;
  }

  if (!question) {
    res.json({ draft: null, clarification: "Please enter your question first." });
    return;
  }

  const formatFullAddress = (addr: string, c: string, pin: string): string => {
    const parts: string[] = [];
    const seen = new Set<string>();
    const addPart = (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      parts.push(cleaned);
    };
    const cityKey = c.trim().toLowerCase();
    for (const segment of addr.split(",")) {
      const cleaned = segment.trim();
      if (!cleaned) continue;
      addPart(cityKey && cleaned.toLowerCase() === cityKey ? c.trim() : cleaned);
    }
    addPart(c);
    addPart(pin);
    return parts.join(", ");
  };

  const fullAddress = formatFullAddress(addressLine, city, pincode);

  try {
    const ex = await extractWithRetry(question, ward, language);
    if (!ex.is_valid_rti) {
      res.json({
        draft: null,
        clarification:
          ex.information_sought[0]?.trim() ||
          "Please specify the exact department/authority, location or ward, and record or timeframe you want under RTI.",
      });
      return;
    }

    const candidates = identifyAuthority(question);
    if (candidates.length === 0) {
      res.json({
        draft: null,
        clarification:
          "No matching public authority found in our directory, or the question is too vague. Please specify the department/service (e.g., roads, water, school, electricity, police, ration/civil supplies) and locality.",
      });
      return;
    }

    const top = candidates[0];
    const fmt = checkFormat(top.authority);
    const draft = draftApplication(
      top.authority,
      ex.information_sought.join("; "),
      ex.period.trim() || "Not specified",
      applicantName,
      fullAddress,
      "",
    );
    const isUrgent =
      ex.is_life_or_liberty || URGENT_WORDS.some((word) => question.toLowerCase().includes(word));

    res.json({
      draft: {
        ...draft,
        reply_period: fmt.reply_period,
        urgent_period: isUrgent ? fmt.urgent_period : null,
      },
    });
  } catch (error) {
    const status = getErrorStatus(error);
    const message = error instanceof Error ? error.message : String(error);
    if (isServerBusyError(error)) {
      res.status(503).json({
        error: message || "Gemini is temporarily busy — please try again in a few seconds.",
      });
      return;
    }
    if (isRateLimitError(error)) {
      res.status(429).json({
        error: message || "Rate limit reached — please wait about 1 minute and try again.",
      });
      return;
    }
    res.status(status && status >= 400 && status < 600 ? status : 502).json({
      error: message || "Gemini request failed.",
    });
  }
});

app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Adhikar server listening on http://0.0.0.0:${PORT}`);
});
