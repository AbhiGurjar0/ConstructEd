# How Concept3D works — plain-language guide

This file is updated after every step. It explains **what is built**, **what each part does**, and
**what is still left**, in simple words.

Last updated: Step A7 (Predict mode, Mistake finder, Ask about this moment)

---

## 1. What is Concept3D in one sentence?

A website where a learner types a concept (like "factorial" or "binary search"), sees it explained
in **3D**, and then runs an example **step by step** — play, pause, go forward, go back.

---

## 2. The main path: Home → Explain → Simulate → Practice

```text
  HOME  ( / )
    - big search box: "What do you want to understand?"
    - example chips: Factorial, Binary search, Queue at a ticket counter, Merge sort
    - saved lesson match  ->  opens the Explain page instantly
    - no saved match      ->  asks the server AI to build a NEW lesson file
                              (saved, marked "AI-generated", opens Explain)
    - AI not available    ->  friendly message + 3 ready suggestions
    - link to the Topic library ( /library )
        |
        v
  LIBRARY  ( /library )
    - cards grouped by category, filter by category and difficulty
    - each card has a 3D thumbnail, difficulty tag, "AI-generated" tag, "Completed" mark
    - buttons: Explain · Simulate · Practice
        |
        v
  EXPLAIN  ( /explain/<topic> )
    - left: 3D scene that changes per chapter + camera focus (tree / stack / whole scene)
    - right: chapter list and short chapter text
    - header badge shows reviewed / ai-generated
    - exit button: "Simulate an example"  ->  /simulate/<topic>
        |
        v
  SIMULATE  ( /simulate/<topic> )
    - 3D call tree + call stack (recursion), array (binary search),
      queue (ticket counter), or blocks/tree/stack/tokens (AI any-concept)
    - Play/Pause, Back, Next, timeline, speed, restart, reset camera, follow active
    - code panel with the current line, "what is happening now", click-to-inspect
    - Change input box: runs the real code in a Web Worker and rebuilds the trace
    - reaching the last step marks the topic "Completed" in the browser
        |
        v
  PRACTICE  ( /practice/<topic> )
    - 3-5 questions built from the lesson's trace (verified lessons)
    - answer by clicking a call block, array cell or person in the 3D scene
    - right: "Correct!" + explanation; wrong: "Not quite." + "Replay this step" animation
    - final score, "Try again", links to Simulate and Library
```

---

## 3. The whole pipeline from a lesson file to 3D

```text
  YOU (browser)
      |
      v
  [1] Choose a lesson                 search, chip, library card, or direct URL
      |
      v
  [2] Load the lesson file            content/lessons/<topic>.json  (verified)
      |                               or data/generated-lessons/<topic>.json (AI)
      v
  [3] Check the lesson file           src/lib/lesson/schema.ts
      |                               (reject bad files before showing anything wrong)
      v
  [4] Player reads the "trace"        src/lib/player/derive.ts + deriveArray.ts + deriveQueue.ts
      |                               (a list of steps: call, return, compare, enqueue, ...)
      v
  [5] 3D scene draws the current step src/components/three + src/components/player
      |
      v
  [6] Controls change only the step   Play/Pause, Back, Next, slider, speed
      number (1, 2, 3 ...)            -> the 3D view always matches that step
```

**Key idea:** a lesson file is **data**, not 3D code. The AI only writes this data. One fixed
3D viewer shows every lesson. That is why every lesson looks the same and cannot show random code.

**Why stepping back is easy:** every step is already saved in the lesson's `trace`. Going back just
means showing `trace[step - 1]`. Nothing is re-calculated or guessed.

### When you change the input (A4 — real code runs)

```text
  You type a new value (for example n = 5) and press Run
      |
      v
  src/components/player/InputBox.tsx        shows the field and the Run button
      |
      v
  src/lib/lesson/input.ts                   checks the limits (e.g. n must be 1..10)
      |
      v
  src/lib/trace/useTraceRunner.ts           starts a Web Worker, max run time 2 seconds
      |
      v
  src/workers/trace.worker.ts               runs the instrumented code off the main thread
      |
      v
  src/lib/trace/runners.ts + tracer.ts      REAL code executes and records each step
      |                                     (max 500 trace steps, then it stops)
      v
  src/lib/lesson/schema.ts                  checks the new trace before showing it
      |
      v
  Player resets to step 1 and plays the new trace.
```

The saved `content/lessons/*.json` files are produced by the same code:
`npm run lessons:build` runs the real code and writes the JSON. A test runs the code again and
compares the result, so a hand-edited or wrong trace cannot slip in.

### When the search box finds no saved lesson (A6 — the AI pipeline)

```text
  HOME SEARCH  (src/components/home/HomeSearch.tsx)
    |
    | 1. saved lesson?  src/lib/lesson/search.ts  findLessonForQuery(query, lessons)
    |    YES -> open /explain/<topic> immediately (no AI cost, no waiting)
    |
    | 2. NO -> POST /api/lessons/resolve  { query }
    |         (src/app/api/lessons/resolve/route.ts -> src/lib/ai/resolve.ts)
    v
  SERVER PIPELINE  (key stays server-side, never sent to the browser)
    |
    | a. Check saved lessons again (verified + earlier AI lessons); if found -> "saved"
    |
    | b. Rate limit: 5 NEW lesson requests per minute per IP  (src/lib/ai/rate-limit.ts)
    |    too many -> HTTP 429 "Try again in N seconds"
    |
    | c. Is LLM_API_KEY set?  (src/lib/ai/llm.ts)
    |    NO -> "unavailable" + friendly message + 3 ready suggestions
    |
    | d. Build the prompt  (src/lib/ai/prompt.ts)
    |    tells the LLM the exact lesson JSON shape, the five general parts
    |    (blocks, stack, tree, arrows, tokens), and the trace rules
    |
    | e. Ask the LLM (OpenAI-compatible chat completions, JSON object only, 25 s timeout)
    |
    | f. Validate  (src/lib/ai/resolve.ts -> validateGeneratedLesson)
    |    - reviewStatus is FORCED to "ai-generated" (the AI cannot mark itself reviewed)
    |    - full Zod schema + trace integrity checks (call/return nesting, ids, limits)
    |    - components may only be the five general parts
    |    - FAILED -> one repair retry with the exact error list
    |
    | g. Still invalid or LLM error -> "unavailable" + friendly message + suggestions
    |
    | h. Valid -> save ONCE  (src/lib/lesson/store.ts)
    |    data/generated-lessons/<topic>.json  (topic made unique if it already exists)
    |    so the same concept is never paid for twice
    |
    v
  Response { kind: "generated", topic } -> browser opens /explain/<topic>
    - Explain/Simulate header shows the "ai-generated" badge
    - Library shows the "AI-generated" tag on its card
    - Next time the same question is asked, step "a" finds the saved file -> "saved"
```

**How an AI "any concept" lesson looks in 3D**

AI lessons may only use the five general parts:

| Part | How the 3D viewer shows it |
|---|---|
| `blocks` | Labelled blocks in the tree (no "base case" text) |
| `tree` | Parent/child layout with connector lines |
| `stack` | Side stack that grows and shrinks |
| `tokens` | A glowing token that moves on `return` steps (label `next: ...`) |
| `arrows` | Flow arrows between parts (available; used by the general component library) |

The same `SimulateScene` picks the right mode from the lesson's `components`:
`callTree`/`callStack` → recursion; `array` → array; `queue` → queue; anything else → generic
concept mode.

### Study tools inside Simulate (A7)

```text
  PREDICT MODE  (toggle in Simulate -> "Study tools")
    ON -> before each next step the player pauses and shows:
      "What happens next?" + 3 options
      (src/lib/player/predict.ts builds the question from the trace:
       the correct option is the next trace step's description,
       distractors come from other steps and safe fallbacks)
    - learner picks an option -> "Correct!" / "Not quite." + the real next description
    - "Show next step" advances the player and closes the prediction
    - the player stays paused while a prediction is waiting for an answer

  MISTAKE FINDER  ("Find my mistake" button)
    -> POST /api/ai/mistake { topic, stepIndex }
       -> src/lib/ai/mistake.ts
          - no LLM key, or invalid / out-of-range AI reply -> grounded step hint
            (template chosen from the current event type: call, return, compare,
             update, enqueue, dequeue, move)
          - LLM configured -> asks for { misunderstanding, tip, replayStep }
            and converts the 1-based replay step to a 0-based trace index
       -> card shows the misunderstanding + tip + "Replay step N"
    -> "Replay step N": pauses, jumps to step N-1, then advances to step N after
       0.7 s so the call / token / highlight animation plays again

  ASK ABOUT THIS MOMENT  (click a call block, array cell or queue person)
    -> SimulatePlayer turns the click into a pick:
       { kind: "call", id } | { kind: "cell", index } | { kind: "queue", label }
    -> AskPanel appears: "Selected: fact(2)" + "Why is this here?" input + Ask
    -> POST /api/ai/ask { topic, stepIndex, pick, question }
       -> src/lib/ai/ask.ts buildAskContext checks the item is really on screen
          at this step and builds grounded facts:
          - call: name, parent, start step, status, value, current step
          - cell: index, value, state, pointers, current step
          - queue person: position, place, queue order, served count, current step
       -> no LLM key or invalid AI reply -> answer built from the trace facts
       -> LLM configured -> answer grounded in those facts + the full trace
    -> panel shows the answer with a "From the trace" or "AI answer" tag
```

---

## 4. What each part is responsible for

### Pages

| Part (file / folder) | What it does | Simple explanation | Status |
|---|---|---|---|
| `src/app/page.tsx` + `src/components/home/HomeSearch.tsx` | Home | Search box, chips, local matching, AI generation request, friendly suggestions, live 3D demo | ✅ A5/A6 |
| `src/app/library/page.tsx` + `src/components/library/LibraryView.tsx` | Topic library | Cards grouped by category, filters, AI-generated tag, completed mark | ✅ A5 |
| `src/components/library/LessonThumbnail.tsx` + `ThumbnailScene.tsx` + `thumb-kind.ts` | 3D thumbnails | Small rotating 3D preview on every library card | ✅ A5 |
| `src/app/explain/[topic]/page.tsx` + `src/components/explain/ExplainPlayer.tsx` | Explain page | Chapter list + text, chapter-based 3D step, camera focus, status badge, "Simulate an example" | ✅ A5/A6 |
| `src/app/simulate/[topic]/page.tsx` + `src/components/player/SimulatePlayer.tsx` | Simulate page | 3D stage, controls, input box, code, description, inspector, page links, study tools (Predict / Mistake finder / Ask) | ✅ A3–A7 |
| `src/app/practice/[topic]/page.tsx` + `src/components/practice/PracticePlayer.tsx` | Practice page | 3–5 questions, click-to-answer in 3D, replay, score summary | ✅ A5 |
| `src/app/api/lessons/resolve/route.ts` | AI API endpoint | `POST /api/lessons/resolve`: saved match or AI-generated lesson, rate limited | ✅ A6 |
| `src/app/api/ai/mistake/route.ts` | Mistake endpoint | `POST /api/ai/mistake`: validates topic/step, rate limits, returns mistake + tip + replay step | ✅ A7 |
| `src/app/api/ai/ask/route.ts` | Ask endpoint | `POST /api/ai/ask`: validates topic/step/pick/question, rate limits, returns grounded answer | ✅ A7 |

### AI pipeline (server-side only)

| Part (file / folder) | What it does | Simple explanation | Status |
|---|---|---|---|
| `src/lib/ai/resolve.ts` | Lesson resolver | Saved check → rate limit → LLM → validate/repair → save → response | ✅ A6 |
| `src/lib/ai/llm.ts` | LLM client | Reads `LLM_API_KEY` on the server and calls an OpenAI-compatible JSON endpoint | ✅ A6 |
| `src/lib/ai/prompt.ts` | Prompts | Tells the AI the exact lesson shape, five general parts, trace rules, repair instructions | ✅ A6 |
| `src/lib/ai/rate-limit.ts` | Rate limiter | Allows 5 new lesson requests (and 10 mistake/ask requests) per minute per IP | ✅ A6/A7 |
| `src/lib/ai/types.ts` | API types | Shared response types for resolve, mistake and ask; pure types safe for the browser | ✅ A6/A7 |
| `src/lib/ai/mistake.ts` | Mistake finder logic | Step-grounded hint fallback + LLM prompt/schema for "Find my mistake" | ✅ A7 |
| `src/lib/ai/ask.ts` | Ask-about-this-moment logic | Validates the clicked item, builds grounded facts, answers from trace or LLM | ✅ A7 |
| `src/lib/lesson/store.ts` | Generated lesson store | Saves AI lessons once in `data/generated-lessons/`, adds `-2` if the topic is taken | ✅ A6 |

### Lesson contract, search and helpers

| Part (file / folder) | What it does | Simple explanation | Status |
|---|---|---|---|
| `src/lib/lesson/schema.ts` | Lesson checker | Rulebook: fields, limits, trace rules, array data, whole-number inputs, keywords; `input` is optional for AI lessons | ✅ A2–A6 |
| `src/lib/lesson/load.ts` | Lesson reader | Reads verified `content/lessons/` first, then `data/generated-lessons/`; checks each | ✅ A3/A6 |
| `src/lib/lesson/summary.ts` | Summary helpers | Lightweight lesson card type + group-by-category (client-safe) | ✅ A5 |
| `src/lib/lesson/catalog.ts` | Lesson catalog | Lists every valid lesson (verified + saved AI) as cards | ✅ A5/A6 |
| `src/lib/lesson/search.ts` | Topic matching | Turns plain-language questions into a lesson match, or suggestions | ✅ A5 |
| `src/lib/lesson/explain.ts` | Explain mapping | Chooses trace step and camera focus for each Explain chapter (incl. general parts) | ✅ A5/A6 |
| `src/lib/lesson/input.ts` | Input checker | Turns typed values into safe values and enforces limits | ✅ A4 |
| `src/lib/practice/generate.ts` + `types.ts` | Practice questions | Builds 3–5 questions for verified DSA lessons; AI generic lessons get none yet | ✅ A5/A6 |
| `src/lib/progress.ts` | Completed mark | Stores completed topic ids in localStorage; Library shows ✓ Completed | ✅ A5 |

### Real code, traces and 3D

| Part (file / folder) | What it does | Simple explanation | Status |
|---|---|---|---|
| `src/lib/trace/tracer.ts` | Trace recorder | Records `call`, `return`, `compare`, `enqueue`, `dequeue`, `update`; stops at 500 steps | ✅ A4 |
| `src/lib/trace/runners.ts` | Real code runners | Instrumented code for factorial, binary search and the ticket counter | ✅ A4 |
| `src/lib/trace/verified-lessons.ts` | Lesson builders | Builds the three verified lesson files from real code traces | ✅ A4 |
| `src/lib/trace/useTraceRunner.ts` | Browser runner | Starts a Web Worker, waits for the trace, hard timeout 2 s | ✅ A4 |
| `src/workers/trace.worker.ts` | Web Worker | Runs instrumented code away from the main thread | ✅ A4 |
| `src/lib/player/derive.ts` | Recursion scene brain | Call tree, call stack and moving token from a trace step | ✅ A3 |
| `src/lib/player/deriveArray.ts` | Array scene brain | Highlighted cells and lo / mid / hi pointers | ✅ A4 |
| `src/lib/player/deriveQueue.ts` | Queue scene brain | Waiting line, joining/leaving person, served count | ✅ A4 |
| `src/store/player.ts` | Player memory | Step, playing, speed, input, follow, selected call, camera reset | ✅ A3 |
| `src/components/player/SimulateScene.tsx` + `SimulateSceneView.tsx` | 3D for a lesson | Picks recursion / array / queue / generic-concept mode; fixed steps + click picks | ✅ A3–A6 |
| `src/components/three/CallTree.tsx` + `CallNode.tsx` | Blocks + tree | One block per call/step; lines, drop-in, glow/dim, return labels; generic mode hides "base case" wording | ✅ A3/A6 |
| `src/components/three/CallStack.tsx` + `ReturnToken.tsx` | Stack + token | Side stack grows/shrinks; glowing token carries a value; generic mode says `next:` | ✅ A3/A6 |
| `src/components/three/ArrayPart.tsx` + `QueuePart.tsx` + `Arrow.tsx` | Array, queue, arrow | Value cells with pointers; waiting queue line; reusable arrow | ✅ A4 |
| `src/components/player/PlayerControls.tsx` | Player buttons | Play/Pause, Back, Next, timeline, speed, restart, camera reset, follow | ✅ A3 |
| `src/components/player/InputBox.tsx` + `CodePanel.tsx` + `CallInspector.tsx` | Input, code, inspect | Change input; highlight current code line; show clicked call details | ✅ A3/A4 |
| `src/components/player/usePlayerTicker.ts` | Auto-play + keys | Advances steps while playing; Space / arrows / Home shortcuts | ✅ A3 |
| `src/lib/player/predict.ts` | Predict questions | Builds "What happens next?" options from the trace (correct = next description) | ✅ A7 |
| `src/components/player/AskPanel.tsx` | Ask box | "Ask about this moment" input + answer card under the 3D panel | ✅ A7 |
| `src/components/player/SimulatePlayer.tsx` | Study tools wiring | Predict toggle/panel, Find my mistake + replay animation, click → Ask pick | ✅ A3–A7 |

### Content, generation and later steps

| Part (file / folder) | What it does | Simple explanation | Status |
|---|---|---|---|
| `content/lessons/factorial.json` | Factorial lesson | Generated from executed code: 5 chapters, 4 code lines, 6 trace steps for n = 3 | ✅ A4 |
| `content/lessons/binary-search.json` | Binary search lesson | Generated from executed code: sorted array, target 23 | ✅ A4 |
| `content/lessons/queue-ticket-counter.json` | Queue lesson | Generated from executed code: people A, B, C, D served first in, first out | ✅ A4 |
| `scripts/build-lessons.ts` | Lesson generator | `npm run lessons:build` writes the three lesson JSON files from real code runs | ✅ A4 |
| `content/knowledge/concepts.json` | Old notes | Short curated notes (not yet injected into AI prompts) | ✅ saved |
| Change and compare / Fly into the call | Optional PRD extras | Brute-force compare tab and camera fly-in (deferred per the PRD drop rule; changing inputs exists from A4, Follow active + chapter camera focus exist) | ⏳ deferred |
| Paste-your-code / accounts / DB | Later versions | Monaco editor, Supabase login, durable lesson storage, progress | ⏳ B2–B3 |

---

## 5. What is completed and what is remaining

### Done

- [x] **A1 — Setup:** Next.js + TypeScript website running; 3D with three.js / React Three Fiber.
- [x] **A2 — Lesson file contract:** Zod schema + correctness checks; tests prove bad lessons fail.
- [x] **A3 — 3D parts + player:** recursion call tree, call stack, return token, controls, code
      highlight, inspector, camera modes.
- [x] **A4 — Real traces + three verified lessons:** factorial (n 1–10), binary search (target
      0–99), queue at a ticket counter (up to 8 people); traces from instrumented code in a Web
      Worker (2 s timeout, 500-step limit); change-input box rebuilds from fresh code.
- [x] **A5 — Pages:** Home search, Library (filters, 3D thumbnails, completed marks), Explain
      (chapters + camera focus), Simulate (input, code, 3D, description, inspector), Practice
      (generated questions, click-to-answer, replay, score).
- [x] **A6 — AI search box + lesson pipeline:**
  - saved lessons open instantly; unsupported concepts go to `POST /api/lessons/resolve`
  - server-side LLM (`LLM_API_KEY`, never in the browser) writes a lesson file using only the five
    general 3D parts (blocks, stack, tree, arrows, tokens)
  - every AI response is validated (schema + trace integrity + general parts only; reviewStatus
    forced to `ai-generated`); one repair retry; friendly fallback with suggestions
  - generated lessons are saved once to `data/generated-lessons/` (gitignored) so they are not paid
    for again; rate limit 5 new lessons per minute per IP
  - generic 3D scene mode shows AI lessons (blocks/tree/stack/tokens) without recursion labels
  - 153 tests pass; typecheck, lint and build pass; full generate → save → open flow verified
    against a local fake LLM server.
- [x] **A7 — Hackathon winning features (Simulate study tools):**
  - **Predict mode**: pauses before the next step and asks "What happens next?" with 3 options;
    correct answer is the next trace description; answer feedback + "Show next step"
  - **Mistake finder**: `POST /api/ai/mistake` returns the likely misunderstanding, a tip, and a
    replay step (AI when configured, grounded step hint otherwise); "Replay step N" animates that
    step in 3D
  - **Ask about this moment**: click a call block, array cell or queue person, ask why it is there;
    `POST /api/ai/ask` answers from grounded trace facts (AI when configured, trace answer otherwise)
  - 191 tests pass; typecheck, lint and build pass; both endpoints verified in dev
  - Dropped first per the PRD rule: Change-and-compare tab, Fly-into-the-call camera

### Remaining

- [ ] **A8 — Submit:** student test, demo video, Devpost write-up, Vercel deploy.
- [ ] **B1–B4 — After the hackathon:** all recursion topics, Version 2 and 3 topics, accounts,
      paste-your-own-code, other subjects.
- [ ] **Optional A7 extras (deferred):** Change-and-compare tab, Fly-into-the-call camera effect.
- [ ] **Small leftovers:** durable AI lesson storage for deployed servers (filesystem today, Supabase
      in Version 2); dedicated "variables" panel in Simulate; inject `content/knowledge/concepts.json`
      into AI prompts; manual phone-width click-through.

---

## 6. How to run it right now

```bash
npm install
cp .env.example .env   # optional: set LLM_API_KEY to turn on AI generation
npm run dev            # open http://localhost:3000
```

Pages:

- Home + AI search: `http://localhost:3000`
- Library: `http://localhost:3000/library`
- Explain: `http://localhost:3000/explain/factorial`
- Simulate: `http://localhost:3000/simulate/binary-search`
- Practice: `http://localhost:3000/practice/queue-ticket-counter`

Topic ids built in: `factorial`, `binary-search`, `queue-ticket-counter`.
Try the AI search with: "How does merge sort work?" (saved -> AI-generated lesson; without a key
you get a friendly message + suggestions).

On a Simulate page, try the study tools:
- **Predict mode** button -> answer "What happens next?" before each step
- **Find my mistake** -> see the likely misunderstanding and click "Replay step N"
- click a block / cell / queue person -> **Ask about this moment** -> type a question
All three work without an AI key (grounded fallbacks); with `LLM_API_KEY` they use the server LLM.

Checks that must pass after every change:

```bash
npm test                # schema, derive, runner, input, catalog, search, explain, practice,
                        # worker, predict, AI prompt/LLM/resolve/mistake/ask/rate-limit/API tests
npm run typecheck
npm run lint
npm run build
npm run lessons:build   # only when changing verified lesson code/metadata
```

---

## 7. Words used in this project (simple dictionary)

| Word | Meaning |
|---|---|
| **Lesson file** | A JSON file describing one topic: chapters, components, trace (and optional code/input). |
| **Trace** | The ordered list of steps (call, return, compare, move, enqueue, dequeue, update). |
| **Step** | One item in the trace. The player always shows exactly one step. |
| **Call tree** | Blocks showing which function call started which other call. |
| **Call stack** | The list of calls that are currently waiting; the newest call is on top. |
| **Base case** | The call that stops the recursion (for factorial, `fact(1)`). Verified recursion lessons only. |
| **Token** | A glowing moving ball that carries a return value back to the parent call. |
| **Enqueue / dequeue** | Join the back of a queue / leave from the front of a queue. |
| **FIFO** | First in, first out — the queue rule. The first person in line is served first. |
| **Runner** | The instrumented function that runs the real algorithm and records each step. |
| **Web Worker** | A background browser thread that runs the code; if it takes over 2 seconds it is stopped. |
| **Schema** | The rulebook a lesson file must follow before the app will trust it. |
| **Explain** | Reading page: chapters + camera movement, then "Simulate an example". |
| **Practice** | Quiz page: click the answer in 3D, replay the step you missed. |
| **AI-generated** | A lesson written by the AI in A6. It uses only the five general 3D parts, is saved once, and always carries an "AI-generated" label. It is never marked as reviewed. |
| **General 3D parts** | blocks, stack, tree, arrows, tokens — the fixed set an AI lesson may choose from. |
| **Predict mode** | The player pauses before the next step and asks "What happens next?" with options. |
| **Mistake finder** | Names the likely misunderstanding at the current step and replays the step that shows the correct idea. |
| **Ask about this moment** | Click an item in 3D and ask why it is there; the answer comes from the trace (and the AI when configured). |
