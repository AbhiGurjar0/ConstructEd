# Concept3D — Step-by-step plan

Source of truth: [PRD 3D concept and DSA visual learning platform.md](PRD%203D%20concept%20and%20DSA%20visual%20learning%20platform.md).
Working name: **Concept3D**. Deadline for the ConstructEd 2026 hackathon: **29 Dec 2026, 11:15 AM IST** (today: 25 Dec 2026).

## Ground rules (from the PRD)

- **The AI never writes fresh 3D code.** It returns a **lesson file** (JSON): text, components to use, and a `trace` of steps.
- **DSA traces come from running real code**, not from the AI's guess.
- **One fixed 3D component library** (blocks, stack, tree, arrows, moving tokens) turned into 3D by one player.
- **Validate every lesson file** against the schema before saving or playing; mark AI-generated lessons clearly.
- **Safety:** AI key stays server-side; never run user code on the server; time-limit loops; save generated lessons so they are paid for once.
- **Platform:** website for desktop and phone browsers. Not in the MVP: mobile app, VR, voice narration, social features, payments.
- Every step has text, and colour is never the only signal.

## What was salvaged from the previous project

The old PICO / Kotlin / Python stack is removed. Only material that fits this product is kept:

- `content/knowledge/concepts.json` — curated notes on recursion, binary search and graph search (rewritten from the old RAG data) for lesson text and AI grounding.
- The 100%-valid / validate-then-repair / fallback ideas from the old validator carry over to lesson-file validation.

## Target repository layout

```text
app/
  page.tsx                    Home (search, chips, live 3D demo)
  library/page.tsx            Topic library
  explain/[topic]/page.tsx    Explain (chapters in 3D)
  simulate/[topic]/page.tsx   Simulate (run an example)
  practice/[topic]/page.tsx   Practice
  api/ai/...                  Server-side LLM routes (key never reaches the browser)
content/
  knowledge/concepts.json     Curated concept notes
  lessons/<topic>.json        Verified lesson files
src/
  lib/lesson/schema.ts        Zod lesson-file schema + validation
  lib/trace/                  Instrumented JS functions + trace recorder
  store/player.ts             Zustand player store (step, speed, input)
  components/three/           Reusable 3D parts (blocks, stack, tree, arrows, tokens)
  components/player/          Controls, timeline, code panel, step description
workers/
  trace.worker.ts             Runs instrumented code in a Web Worker with a time limit
```

---

# Phase A — Hackathon (25–29 Dec 2026)

## Step A1 — Project setup (PRD Step 1) · 0.5 day

- [ ] Create the Next.js + TypeScript app at the repo root (App Router)
- [ ] Add three.js, React Three Fiber, drei, Zustand, Zod, GSAP (or react-spring)
- [ ] Show one rotating 3D block with camera controls (rotate, zoom, pan)
- [ ] Add `.env.example` (LLM key stays server-side)
- [ ] Deploy to Vercel

**Done when:** the deployed URL shows a rotating 3D block and `npm run build` passes.

## Step A2 — Lesson file contract (PRD "Lesson file example") · 0.5 day

- [ ] Define the lesson schema with Zod: `topic`, `components`, `chapters[]`, `trace[]`, version, review status
- [ ] Define trace event types for recursion, arrays and a queue: `call`, `return`, `compare`, `move`, `enqueue`, `dequeue`, `update`
- [ ] Validate a hand-written `factorial` lesson against the schema; write good/bad fixture tests
- [ ] Add design rule: the player only reads `trace`, so pause / step back are just a step number

**Done when:** `npm test` accepts a valid lesson file and rejects malformed ones with clear errors.

## Step A3 — 3D parts and player (PRD Build order 1) · 1–1.5 days

**3D parts (generic, fixed library)**

- [ ] Blocks, stack, tree, arrows, moving tokens
- [ ] Recursion visuals: one block per call drops into a growing call tree; active call glows; waiting calls dim; base case has its own colour **and** label; return values travel up as moving tokens; side stack rises and falls in step with the tree
- [ ] Array component: cells with a highlighted range and pointers (for binary search)
- [ ] Queue component: waiting line with enqueue/dequeue moves (for the ticket-counter lesson)

**Player (every lesson uses this one)**

- [ ] Zustand store: current step, playing, speed, input
- [ ] Play / pause, step forward / back, timeline slider, speed (0.5×, 1×, 2×), restart
- [ ] Code panel with the current line highlighted and a one-line "what is happening now"
- [ ] Camera: orbit controls, reset camera, follow mode (keeps the active item in view)
- [ ] Click an item to inspect that call's values and parent
- [ ] Every step has text; colour is never the only signal

**Done when:** the factorial trace plays end to end in 3D and you can stop, rewind and jump to any step.

## Step A4 — Three verified lessons (PRD Build order 2) · 1 day

- [ ] **Recursion**: factorial (the first perfect lesson)
- [ ] **Binary search**: sorted array, halving the range step by step
- [ ] **Queue at a ticket counter**: serve people in order (enqueue / dequeue)
- [ ] Traces recorded by running real instrumented JavaScript in a **Web Worker** with a time limit
- [ ] Input limits (e.g. factorial n ≤ 10, Fibonacci n ≤ 7) and a "change input" box that rebuilds the simulation
- [ ] Tests: every verified lesson file validates, and every trace step comes from executed code

**Done when:** all three lessons open, accept input, play in 3D, and match the code line by line.

## Step A5 — Pages: Home, Library, Explain, Simulate, Practice (PRD pages 1–4, 7) · 1 day

- [ ] **Home**: headline, large search box ("What do you want to understand?"), example chips, one live 3D demo; friendly "not supported yet" message with suggestions
- [ ] **Topic library**: cards grouped by category with difficulty and a 3D thumbnail; filters; "completed" mark
- [ ] **Explain**: large 3D scene, chapter list + short chapter text (real life → the parts → how calls stack up → how values return → common mistakes), "Simulate an example" exit button
- [ ] **Simulate**: input box, code panel, 3D call tree + call stack + variables, "what is happening now", click-to-inspect
- [ ] **Practice**: 3–5 questions per topic (e.g. "which call returns next?"), answered by clicking a node; replay the missed step

**Done when:** the main path Home → Explain → Simulate → Practice works end to end on desktop and phone widths.

## Step A6 — AI search box and lesson pipeline (PRD Build order 3) · 0.5–1 day

- [ ] Topic matching: typed question → supported lesson (saved lesson plays immediately)
- [ ] If unsupported: server-side LLM writes chapter text and picks components against the lesson schema
- [ ] "Any concept" lessons use the five general 3D parts (blocks, stack, tree, arrows, moving tokens) and are marked **AI-generated**
- [ ] Validate every AI response against the schema; reject/repair or show a clear fallback
- [ ] Save each generated lesson so it is paid for only once
- [ ] Keep the AI key server-side; rate-limit requests

**Done when:** typing "How does recursion work?" opens the verified recursion lesson instantly, and an unsupported concept returns a valid AI-generated lesson or a friendly suggestion.

## Step A7 — Hackathon winning features (PRD Build order 4) · 0.5–1 day

- [ ] **Predict mode** (must): lesson pauses and asks what happens next before revealing the step
- [ ] **Mistake finder** (must): names the likely misunderstanding and replays that step
- [ ] **Ask about this moment** (must): click a block and ask why it is there; answer is grounded in the trace
- [ ] **Change and compare** (should): new inputs, or brute force beside optimal
- [ ] **Fly into the call** (could): camera moves into a recursive call
- [ ] Rule: if time runs short, drop compare and the camera effect first

**Done when:** predict, mistake finder and ask-about-this-moment work inside the Simulate player.

## Step A8 — Student test, demo video and submission (PRD Build order 5) · 1 day

- [ ] Run a short before/after quiz with 5–10 students; record the result
- [ ] Student test: watch them learn one topic without help; fix what confused them
- [ ] Record the demo video (≤ 3 minutes): type a concept, 3D explain, simulate, predict/mistake features, AI search box
- [ ] Devpost write-up: inspiration, how it was built, AI tools and models, future plans
- [ ] Verify freezes/perf: prepared lesson < 3 s, generated < 30 s, ~60 fps on a laptop, works on phone browser
- [ ] Final deploy and submit **before 29 Dec 2026, 11:15 AM IST**

**Done when:** live URL + demo video + Devpost entry are submitted.

---

# Phase B — Full MVP (after the hackathon)

## Step B1 — Recursion topic pack (PRD MVP table)

- [ ] Add the remaining recursion topics with real code traces: Fibonacci, sum of array, reverse string, power, Tower of Hanoi, merge sort, permutations, subsets
- [ ] Add whatever components they need (array, tower, tokens) while keeping the fixed library small
- [ ] Input limits for every topic; tests for every trace

## Step B2 — Version 2 topics and pages

- [ ] Arrays, stack, queue, linked list, sorting, binary trees
- [ ] Typed plain-language concept input for all supported topics
- [ ] DSA problem page: statement, brute-force vs optimal tabs, hints, simulation per approach
- [ ] Sign in and dashboard with Supabase (recent topics, progress, saved simulations); lessons still work without an account

## Step B3 — Version 3

- [ ] Graphs, dynamic programming, heaps
- [ ] My code: Monaco editor + input + Run, with the same 3D player; JavaScript in a Web Worker, Python later with Pyodide
- [ ] Share link that opens the same topic, input and step
- [ ] Expand Practice and quiz bank

## Step B4 — Later

- [ ] New subjects: physics, math, operating systems, networking, each with its own component pack
- [ ] Mobile browser performance pass; analytics and feedback loop
- [ ] Revisit open questions: first user (college DSA vs interview), first code language, languages (English only vs Hindi), pricing

---

# Suggested schedule for the hackathon (25–29 Dec)

| Date | Focus | Steps |
|---|---|---|
| Fri 25 Dec | Scaffold, deploy, lesson schema, start player | A1, A2, start A3 |
| Sat 26 Dec | Finish player + 3D parts; first verified lesson (factorial) | A3, A4 |
| Sun 27 Dec | All three lessons; pages; AI search box | A4, A5, A6 |
| Mon 28 Dec | Winning features; student test; demo video; write-up | A7, A8 |
| Tue 29 Dec (morning) | Buffer, final deploy, submit before 11:15 AM IST | A8 |
