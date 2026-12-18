// Shared data model. Everything a founder creates lives in their own browser
// (localStorage); the server only proxies model calls and never stores data.

export type HypothesisType = "customer" | "problem" | "solution" | "willingness_to_pay";
export type Verdict = "validated" | "invalidated" | "unclear";

export interface Hypothesis {
  id: string;
  text: string;
  type: HypothesisType;
  /** Founder's decision. The agent never sets this. */
  verdict?: Verdict;
  founderNote?: string;
}

export interface Icp {
  description: string;
  /** OpenStreetMap tags like "amenity=restaurant" used by the scout. */
  osmTags: string[];
  location: string;
  /** "business": owners/staff of businesses on the map. "individual": consumers, travellers, employees… who are not on a map. */
  customerKind?: "business" | "individual";
  /** For individuals: concrete places and channels where the founder can reach them. */
  whereToFind?: string[];
}

/** One line of a transcript. `t` is seconds from start (audio) when known. */
export interface Line {
  id: number;
  t?: number;
  speaker?: string;
  text: string;
}

export interface Quote {
  lineId: number;
  text: string;
  /** Set on the client: does the quote really appear in that line? */
  verified?: boolean;
}

export interface Pain {
  title: string;
  severity: number; // 1-5
  quotes: Quote[];
}

export type Stance = "supports" | "contradicts" | "mixed" | "no_evidence";

export interface HypothesisEvidence {
  hypothesisId: string;
  stance: Stance;
  reasoning: string;
  quotes: Quote[];
}

export interface LeadingQuestion {
  lineId: number;
  question: string;
  issue: string;
  betterQuestion: string;
}

export interface WeakSignal {
  lineId: number;
  text: string;
  why: string;
}

export interface Analysis {
  summary: string;
  pains: Pain[];
  hypothesisEvidence: HypothesisEvidence[];
  leadingQuestions: LeadingQuestion[];
  /** Compliments, hypotheticals ("I would…"), and future promises: not evidence. */
  weakSignals: WeakSignal[];
  followUps: string[];
  /** Founder talk share in %, computed from speaker labels when available. */
  founderTalkShare?: number;
  chunks: number;
  analyzedAt: string;
}

export interface Interview {
  id: string;
  name: string;
  role: string;
  source: "audio" | "text";
  /** Audio was machine-translated to English: quotes are translations. */
  translated?: boolean;
  consent: boolean;
  lines: Line[];
  analysis?: Analysis;
  createdAt: string;
}

export interface Fit {
  score: number; // 0-100
  reasons: string[];
  evidence: { quote: string; verified?: boolean }[];
  sourceUrl: string;
}

export type ProspectStatus = "new" | "approved" | "rejected" | "sent";

export interface Prospect {
  id: string;
  name: string;
  category: string;
  address?: string;
  website?: string;
  email?: string;
  emailSource?: string;
  /** Phone as listed (OSM or website); WhatsApp number if listed separately. */
  phone?: string;
  whatsapp?: string;
  instagram?: string;
  osmUrl?: string;
  fit?: Fit;
  status: ProspectStatus;
  rejectReason?: string;
  draft?: Draft;
}

export type Channel = "email" | "whatsapp";

export interface Draft {
  channel?: Channel; // undefined = email (older drafts)
  subject: string;
  body: string;
}

export interface CoachQuestion {
  section: string;
  question: string;
  tests: string; // hypothesis id or "general"
  why: string;
}

export interface QuestionAudit {
  original: string;
  problem: string;
  rewrite: string;
  ok: boolean;
}

export interface Script {
  questions: CoachQuestion[];
  audit: QuestionAudit[];
}

export interface Challenge {
  hypothesisId: string;
  evidenceSummary: string;
  agentReading: Stance;
  agreesWithFounder: boolean;
  challenge: string;
  whatWouldChangeMyMind: string;
  missingEvidence: string;
  /** Founder's answer to the challenge. */
  response?: string;
}

export interface ChallengeResult {
  challenges: Challenge[];
  blindSpots: string[];
  createdAt: string;
}

export interface RunLogEntry {
  at: string;
  agent: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  ms: number;
  attempts: number;
  ok: boolean;
  note?: string;
}

export interface Project {
  id: string;
  name: string;
  idea: string;
  icp?: Icp;
  hypotheses: Hypothesis[];
  prospects: Prospect[];
  script?: Script;
  interviews: Interview[];
  challenge?: ChallengeResult;
  decision?: { text: string; decidedAt: string };
  runLog: RunLogEntry[];
  createdAt: string;
}

/** Metadata every agent endpoint returns alongside its result. */
export interface AgentMeta {
  agent: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  ms: number;
  attempts: number;
}
