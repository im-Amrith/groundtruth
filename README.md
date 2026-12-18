# Groundtruth: customer discovery that argues back

**AI Agents for Founders Challenge, HETIC 2026**

Founders are told to "talk to customers", but the work around it is slow, and the conclusions are often biased:

- Finding people takes hours.
- Writing emails takes hours.
- Leading questions get polite yeses.
- Synthesis is done from memory.

Groundtruth is an agent workflow that does the busywork of customer discovery and then **challenges the founder's conclusions** instead of rubber-stamping them.

```
Idea → Hypotheses → Find people → Outreach → Question script → Interview → Transcript → Evidence → Founder verdicts → Devil's advocate → Decision
                       🧑 #1 approve leads & every message    🧑 #2 edit questions                       🧑 #3 verdicts, answer challenges, decide
```

The flow has 3 human checkpoints:

- **#1:** approve each lead and every email or WhatsApp message.
- **#2:** edit the interview questions.
- **#3:** give the verdicts, answer the agent's challenges, and make the decision.

It runs entirely on **free models** (Groq free tier: open-weight `gpt-oss` / Qwen + Whisper) and free data (OpenStreetMap). The cost is €0.

---

## What it does

| Step | Agent does | Founder decides |
|---|---|---|
| 1. Hypotheses | Turns the idea into 4–6 falsifiable hypotheses + an ideal customer profile; flags the riskiest | Edits, deletes, adds hypotheses |
| 2. Find people | Finds real local businesses on OpenStreetMap (anywhere in the world: tested in Lyon, Bengaluru, Mumbai, Delhi), reads their website, scores fit with **quotes from the site (checked to appear on the page)**, finds a public email, phone, WhatsApp or Instagram, drafts a short *interview request* (not a pitch) **by email or WhatsApp**. If the customers are **individuals** (travellers, students, consumers) rather than businesses, it says so, suggests where to reach them, and offers map searches only for businesses that can introduce the founder | **Checkpoint 1:** approves/rejects each lead *with a reason* (fed back into scoring); edits every message. A **rule-based pre-send gate** blocks placeholders, missing opt-out, too many links, overlong emails. **The agent cannot send**: the message opens in the founder's own Gmail or WhatsApp. The gate also blocks a message if the AI invented a sender name. |
| 3. Prepare | Writes a past-behaviour interview script mapped to hypotheses; **audits the founder's own questions** for leading / hypothetical / pitching wording and rewrites them | **Checkpoint 2:** edits the script, re-runs the audit on their edits |
| 4. Interviews | Records or uploads audio → **free Whisper** transcript (split into chunks in the browser) in 12 languages incl. Hindi, Kannada, Tamil, Telugu, Marathi, Bengali, with optional translation to English, or paste a transcript in any language. Extracts pains, per-hypothesis stance, **verbatim quotes with line numbers checked against the transcript**, the founder's leading questions, weak signals (compliments, hypotheticals), and talk-time ratio | Fixes the transcript before analysis; clicks any quote to see it in context |
| 5. Decide | Evidence matrix (hypothesis × interview). **Devil's advocate** argues against the founder's verdicts where evidence is thin, says what would change its mind, lists blind spots. Proposes next-round hypotheses | **Checkpoint 3:** gives every verdict *before* the agent comments, answers each challenge, writes the decision. Rule-based warnings (no AI) flag verdicts that outrun the evidence. Exports a decision memo. |
| Run log | Every model call: agent, model, tokens, latency, retries | Full transparency |

## Try it

- **Demo video (≤ 3 min):** _YouTube/Vimeo link: to be added_
- **Hosted demo (free, no sign-up, no key needed):** https://groundtruth-mocha-kappa.vercel.app
- **Code:** this repository. To run it yourself you only need a free Groq key (see below).
- Click a demo: **Bengaluru: kirana credit** (includes an interview in Hindi) or **Lyon: restaurant scheduling**. Each has 4 fictional interviews, one full of leading questions and one contradicting the idea. Analyse them and check whether the agent catches the bias, then call a hypothesis "validated" and see the agent push back.

## Run locally

Requirements: Node.js 20+ and a free Groq API key ([console.groq.com/keys](https://console.groq.com/keys), no card needed).

```bash
git clone https://github.com/im-Amrith/groundtruth.git
cd groundtruth
npm install
cp .env.example .env.local   # then put your key in GROQ_API_KEY
npm run dev                  # http://localhost:3000
```

Without a server key, each user can paste their own free key in **Settings** (stored only in their browser).

**No secrets in this repo:** `.env*` files are git-ignored; only `.env.example` (empty values) is committed. Never commit a real key.

Before using outreach, open **Settings** and set your name (messages are blocked until it is set) and, in India, phone country code `91`.

### Deploy (free)

1. Push to GitHub.
2. Import the repo in Vercel (Hobby plan).
3. Add `GROQ_API_KEY` as an environment variable.
4. Deploy.

`DEMO_RATE_LIMIT_PER_MIN` (default 12) limits each visitor's calls on the shared key.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (all project data stays here: localStorage)"]
    UI[Next.js UI<br/>5 steps + run log]
    AUD[Audio prep<br/>decode → 16 kHz mono → 110 s WAV chunks]
    VER[Quote verifier<br/>+ chunk merger]
    GATE[Pre-send gate<br/>rules, no AI]
    RULES[Verdict sanity rules<br/>no AI]
  end
  subgraph Server["Next.js route handlers (stateless proxy)"]
    H[/api/hypotheses/]
    S1[/api/scout/plan/]
    S2[/api/scout/search/]
    S3[/api/scout/enrich/]
    O[/api/outreach/]
    C[/api/coach/]
    T[/api/transcribe/]
    A[/api/analyze/]
    D[/api/challenge/]
    G[Groq client<br/>model fallback chain · 429 backoff<br/>JSON mode + zod validation + repair retry]
  end
  subgraph Free["Free services"]
    GQ[(Groq free tier<br/>gpt-oss-120b / 20b, Qwen<br/>whisper-large-v3-turbo)]
    OSM[(OpenStreetMap<br/>Overpass mirrors → Nominatim fallback)]
    WEB[(Business websites<br/>+ Jina Reader fallback)]
  end
  UI --> H & S1 & S2 & S3 & O & C & A & D
  AUD --> T
  H & S1 & S3 & O & C & A & D --> G --> GQ
  T --> GQ
  S2 --> OSM
  S3 --> WEB
  A --> VER --> UI
  O --> GATE --> MAIL[Founder's own Gmail or WhatsApp<br/>human sends]
```

**Reliability design:**

- **Model fallback:** each agent tries a chain of free models. A short 429 waits and retries; a daily-quota 429, a 413, or a retired model moves to the next model.
- **Output checks:** model output is JSON-mode, validated with zod. Invalid output gets one repair retry; if that fails, the UI shows the raw output instead of guessing.
- **Long interviews** are split so each request fits the free tier's per-minute token limit. The chunk results are merged by code, with no extra AI call.
- **Long audio** is cut into chunks in the browser, so uploads stay under serverless request-size limits.
- **Quote checking:** every quote is checked to appear word-for-word in the cited transcript line. Unverified quotes are flagged ⚠ and are left out of the devil's-advocate evidence.
- **OpenStreetMap** search falls back across 4 public Overpass mirrors, then to Nominatim (paged, max 1 request/second per its usage policy). Broken mirrors that return an HTML error page with HTTP 200 are detected.
- **Website reading** has a basic guard against fetching private network addresses (an SSRF guard).

## AI Disclosure Statement

### Models used at runtime (all free)

| Model / service | Provider | Role in the agent | Plan | Calls per run* |
|---|---|---|---|---|
| `openai/gpt-oss-120b` (open-weight), fallbacks `qwen/qwen3.8-27b`, `openai/gpt-oss-20b` (both open-weight) | Groq | Hypothesis Builder, Interview Coach, Synthesizer + Bias Auditor, Devil's Advocate, Outreach Writer | Free tier | ~1 + 1 + 1 per interview (more for long ones) + 1 + 1 per email |
| `openai/gpt-oss-20b` (open-weight), fallbacks `qwen/qwen3.8-27b`, `gpt-oss-120b` | Groq | Prospect fit scoring, map-tag planning | Free tier | 1 per researched lead + 1 |
| `whisper-large-v3-turbo` (open-weight), fallback `whisper-large-v3`; `whisper-large-v3` for translate-to-English | Groq | Speech-to-text (12 languages), optional translation to English | Free tier | 1 per ~110 s of audio |
| Nominatim + Overpass (OpenStreetMap) | OSM community | Find local businesses | Free, no key | 2 per search |
| Jina Reader | Jina AI | Fallback reader for JS-heavy websites | Free, no key | 0–1 per lead |

\*_Measured on the demo project (17 Dec 2026, Run log tab): analysing one short interview ≈ 1.3–2.3K tokens, 1.4–4.7 s; one lead fit score ≈ 1.5K tokens, ~0.7 s; one email ≈ 0.7K tokens, ~1 s; devil's advocate ≈ 2.1K tokens, 2.5 s; 2.4 min of audio = 2 Whisper calls, 2 s. A full round (5 interviews, 6 leads researched, 1 email, 1 challenge) was 16 calls and ≈ 24K tokens, all within free-tier limits. Longer real interviews (30 min ≈ 7K tokens) are split into 2–3 calls each._

The free-tier limits we design for are about 8K tokens per minute and about 100–1,000 requests per day per model, depending on the model; check console.groq.com/settings/limits. No paid credits or subscriptions are used at runtime.

### AI used to build it (declared as the rules require)

- **Claude Code** (Anthropic, model Claude Opus 5.5) wrote most of the code, prompts and this documentation, under the team's direction, and ran the tests described below. It is a paid tool used **only for building**; it is not part of the agent's runtime.
- **Persona prompts** were adapted from [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) (MIT): `product-feedback-synthesizer`, `product-trend-researcher`, `design-ux-researcher`, `sales-discovery-coach`, `sales-outbound-strategist`. They were shortened and rewritten for JSON output and small free-tier context windows.
- **Pipeline design** (free OSM discovery → site signals → approval Outbox → rule-based pre-send gate) was inspired by [ethanplusai/sellbird](https://github.com/ethanplusai/sellbird) (AGPL-3.0). No Sellbird code is copied. Sellbird itself runs on a paid Claude/ChatGPT plan, so we rebuilt the ideas on free models.

## Time-Saved Report

_Measure these with a stopwatch on a real run, and replace the estimates._

| Task | Before (manual) | After (with Groundtruth) | How measured |
|---|---|---|---|
| Turn idea into testable hypotheses + ICP | ~45 min | ~5 min (incl. editing) | estimate / _measure_ |
| Find 20 relevant local businesses + contact emails | ~2 h | ~15 min | estimate / _measure_ |
| Write 10 personalised interview requests | ~1 h 15 | ~15 min (review + edit) | estimate / _measure_ |
| Prepare an unbiased interview script | ~30 min | ~5 min | estimate / _measure_ |
| Transcribe + synthesise 4 interviews (re-listen, pull quotes, tally per hypothesis) | ~4–5 h | ~20 min (incl. fixing transcripts, checking quotes) | estimate / _measure_ |
| **Total for one discovery round** | **~9 h** | **~1 h** | |

How the estimates were made: the "before" times are typical manual times for each task (searching maps and websites by hand, ~6 min per personal email, re-listening to interviews at ~1–1.5× their length plus note-taking). The "after" times are the measured agent time (seconds per step, see the Run log figures above) plus our estimate of the founder's review time, which dominates. We have not yet timed a full round with a real founder; the table will be updated with stopwatch numbers.

What we do **not** claim to save: the interviews themselves, and the thinking. The checkpoints are designed to take the founder's time on purpose.

## Human Judgment

- **What the agent does:**
  - Drafts hypotheses, finds and researches leads, drafts emails and questions.
  - Transcribes and extracts evidence with quotes it can verify.
  - Audits the founder's interviewing.
  - Argues against the founder's verdicts.
- **What the human decides:**
  - Which hypotheses to test, and who to contact.
  - Every word sent: the agent **cannot send email or WhatsApp messages**; it only opens a draft in the founder's own app.
  - Which questions to ask, and whether the transcript is correct.
  - Each hypothesis verdict, and the final persevere / pivot / stop decision.
- **Why:**
  - Contacting real people is an outbound action with reputational and legal consequences (GDPR).
  - Interpreting interviews is where founders fool themselves.
  - So the agent's job is to make self-deception harder, not to decide. That is why the founder's verdict comes **before** the devil's advocate, so it argues with the founder's view instead of anchoring it.
  - Rule-based (non-AI) checks back up the AI where the stakes are clearest: the pre-send gate and the warning on a verdict with a small sample.

## Responsible AI

- **Data used:**
  - The founder's idea and the interview transcripts.
  - Public business listings from OpenStreetMap (name, address, website, public business phone/email), and the text of each business's own website.
  - No personal-profile scraping (no LinkedIn) and no bought contact data.
- **Privacy:**
  - Projects are stored only in the user's browser (localStorage). The server is a stateless proxy and stores nothing.
  - Audio is processed once and never stored.
  - Recording requires a consent checkbox.
  - Transcripts and prompts are sent to Groq for inference. Users should read Groq's data policy and avoid uploading sensitive personal data.
- **Outreach ethics:**
  - The emails ask to learn, they don't sell.
  - An opt-out line is mandatory (the gate blocks emails without one).
  - A human sends every message from their own email or WhatsApp account. WhatsApp is only opened via a `wa.me` link, never automated (automated WhatsApp messaging breaks WhatsApp's terms).
  - Under GDPR, contacting businesses through public business addresses usually relies on legitimate interest. Founders remain responsible for compliance.
- **Known limitations and failure cases:**
  - Whisper mishears names, numbers and accents. The app prompts the user to fix the transcript before analysis.
  - Plain transcription doesn't separate speakers. Without speaker labels the talk-time ratio isn't available and the bias audit infers who asked.
  - Small free models can misjudge a hypothesis's stance or miss nuance. Quotes are checked, but the *interpretation* is not.
  - Splitting long interviews can lose context across chunk borders.
  - OpenStreetMap coverage is uneven. In Indian cities small shops (kiranas) are thinly mapped (7 found in Bengaluru vs 24 supermarkets and 25 restaurants), and few businesses list an email, which is why WhatsApp/phone outreach exists. B2B software buyers and consumers are not on OSM, so you add them manually. The app detects consumer ideas (the AI labels the customer type, which the founder can change) and a rule flags map tags that describe places rather than businesses (e.g. `aeroway=aerodrome`).
  - Phone numbers in map data are hand-typed: landlines without an area code produce a wrong WhatsApp number. The number is shown before sending; the founder must check it.
  - Indian languages: Whisper is weaker on code-mixed speech (Hinglish, Kanglish) and on local words; the app sends the project's idea as a vocabulary hint, which fixed "khata" being heard as "cat" in our test. A wrong language setting produces nonsense, so Auto-detect is the default. Translated interviews are marked: their quotes are translations, not the speaker's exact words.
  - Free-tier rate limits can slow long runs. The app waits, falls back to other models, and shows clear errors.
- **Bias:**
  - Samples found on OSM over-represent businesses with websites.
  - The model may favour fluent English speakers' answers.
  - The devil's advocate is prompted to disagree and may over-challenge. Treat it as a sparring partner, not an authority.

## How we tested it

Every AI step was run against the real free models, and the search against real map data, not mock responses:

- **Unit checks (no AI):** quote verification (a fabricated quote is flagged, a quote cited on the wrong line is corrected, Hindi/Devanagari quotes verify), phone-number to WhatsApp conversion, and the pre-send gate (placeholder, missing opt-out, invented sender name).
- **Real searches:** OpenStreetMap searches returned real businesses in Lyon, Bengaluru (25 restaurants, 24 supermarkets, 7 convenience stores), Mumbai and Delhi; websites were fetched and scored.
- **Full app runs** in a browser on both demo projects: all interviews analysed with every quote verified (20/20 Lyon, 16/16 Bengaluru incl. the Hindi interview); every leading question in the "biased" demo interview was caught; the devil's advocate challenged all over-confident verdicts.
- **Audio:** synthetic speech files (text-to-speech, not real people) transcribed in 110 s chunks, in English, Hindi mode and translate-to-English mode.

Bugs these tests found and we fixed: the model inventing a sender name in outreach (now blocked by the gate), fit scores that were too harsh, public map servers failing (mirror + fallback chain), Whisper hearing "khata" as "cat" (vocabulary hint), and quotes from audio failing to verify because Whisper splits sentences (multi-line matching).

**Not yet tested:** real recorded interviews (noise, accents, code-mixed Hinglish), in-browser microphone recording on every browser, and load from many judges at once on the shared key.

The demo interviews are **fictional**, written for the demo; any resemblance to real people is unintended.

## Project structure

```
src/
  app/api/*/route.ts     agent endpoints (stateless)
  lib/server/groq.ts     free-model client: fallback chain, backoff, validation
  lib/server/prompts.ts  agent personas (adapted from agency-agents, MIT)
  lib/schemas.ts         zod schemas for model output
  lib/transcript.ts      parsing, chunking, quote verification, merge
  lib/gate.ts            rule-based pre-send checks
  lib/audio.ts           in-browser audio chunking for Whisper
  components/steps/*     the 5 steps
```

## Credits and licences

- Prompts adapted from [agency-agents](https://github.com/msitarzewski/agency-agents), MIT License, Copyright (c) 2025 AgentLand Contributors. The full notice is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- This project's own code is released under the [MIT License](LICENSE).
- Pipeline ideas from [Sellbird](https://github.com/ethanplusai/sellbird) (design only, no code).
- Map data © OpenStreetMap contributors, ODbL.
