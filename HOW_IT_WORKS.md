# How Concept3D works — plain-language guide

This file is updated after every step. It explains **what is built**, **what each part does**, and
**what is still left**, in simple words.

Last updated for the advanced pack. The library now includes 23 verified lessons.

---

## 1. What is Concept3D in one sentence?

A website where a learner types a concept (like "factorial" or "binary search"), sees it explained
in **3D**, and then runs an example **step by step** — play, pause, go forward, go back.

---

## 2. The main path: Home → Explain → Simulate → Practice

```text
  HOME  ( / )
    - big search box: "What do you want to understand?"
    - example chips: Factorial, Binary search, Queue at a ticket counter (none selected by default)
    - "Show me" button is disabled until the search box has text
    - saved lesson match  ->  opens the Explain page instantly
    - no saved match      ->  asks the server AI to build a NEW lesson file
                              (saved, marked "AI-generated", opens Explain)
    - AI not available    ->  friendly message + 3 ready suggestions
    - top nav: Home · Library · Profile (current page highlighted; Home is the default)
        |
        v
  PROFILE  ( /profile )
    - edit your name, bio and avatar color, bookmark lessons and see your progress
        |
        v
  LIBRARY  ( /library )
    - top nav: Home · Library · Profile (Library highlighted)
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
    - 3–5 questions about the lesson example, with replay from its trace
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

### How the code walkthrough works

In Simulate, Play, Back, Next and the slider follow the code in the order it runs.
Each step shows the exact line, what it means and what happens with this input.
Select any line to pause and read its explanation, even when the program skips that line.
Play resumes from the same point. A closing brace marks the end of a group of instructions.

- `src/lib/trace/line-explanations.ts` explains each line in the ticket counter, factorial and binary search lessons. `verified-lessons.ts` includes those explanations in the saved lessons.
- `runners.ts` and `tracer.ts` record each check and loop turn in the real run. For example, the first arrival makes line 6 skip lines 7 and 8. The second arrival lets the first person get a ticket.
- `src/lib/lesson/schema.ts` checks the line numbers and requires one explanation per line when a guide is supplied.
- `src/lib/player/walkthrough.ts` inserts reading steps between scene changes. `src/store/player.ts` tracks the position in that longer list. Each reading step points to the last scene change so moving back and forth keeps the 3D view in sync. Explain and Practice still use the original scene changes.
- `CodePanel.tsx` keeps the highlighted line in view as its explanation changes. `globals.css` tightens the spacing and sizes the code list for shorter laptop screens. `PlayerControls.tsx` shows the time to the next step. `usePlayerTicker.ts` and `src/lib/player/playback.ts` give the opening function definition 1.5 seconds at normal speed, then allow nine seconds to read each guided step. Pausing or changing speed keeps the time already spent on that step.
- `src/store/player.ts` stops playback as soon as the final step appears. Replay starts at step 1 with the same input and speed. Restart goes to step 1 and waits for Play. If Predict mode is waiting for an answer, the controls point to the question below.
- `SimulateScene.tsx` waits for each assignment before showing a search pointer.

The selected call and answers from `src/lib/ai/ask.ts` use the step numbers visible in the walkthrough.
Lessons without a guide still show their existing step descriptions. Future code lessons need their own explanations and recorded line visits.

### Seeing a function run

The verified Simulate lessons open with a diagram. The outer scope holds the name that points to the function. A call creates a frame, which is the workspace for its inputs and local variables. Every recursive call has its own frame.

- `src/lib/trace/runners.ts` records the definition, arguments, reads, checks and the end of each loop turn. `tracer.ts` attaches these details to the visited lines. `src/lib/lesson/schema.ts` validates them before playback.
- `src/lib/player/execution.ts` replays those details and the original trace up to the selected step. It keeps the saved values of waiting calls, removes names when their block ends and passes return values back to the caller. Going back restores the earlier values.
- `src/components/player/ExecutionStage.tsx` and `execution.module.css` show the calculation and the current frame alongside the 3D scene. Follow the dotted arrows to see which values a line uses. For example, when `served += 1` runs, the old count travels into the addition and the new count travels back to `served`.
- `src/lib/player/transfers.ts` picks the values from the selected step and its saved variables. A queue size check carries the length. An array lookup carries the selected value. A long array can travel as its changed entries or item count while its card shows the full contents.
- `src/components/player/ValuePaths.tsx` connects the calculation to the active cards and 3D labels. The paths follow camera moves and wrap around rows on small screens. Arrowheads and text stay visible when reduced motion is on. Future lessons need recorded operands for these links.
- In the ticket counter, watch `person` expire while its letter stays in the array. The arrow beside an array represents a reference to that list. In binary search, watch `mid` select an array cell. In factorial, see the caller keep its own `n` until the smaller call returns.

This view models the JavaScript values the lesson uses. It does not inspect physical memory addresses or engine internals. New algorithms need recorded operations and matching tests before they can show this view.

### Advanced lessons

Choose **Library → Advanced** to browse 20 more topics. Search by title or a keyword such as KMP. Each lesson has four chapters, an example you can change, an explanation for each line and three practice questions about the original example.

| Category | Lessons |
| --- | --- |
| Dynamic programming | Burst balloons, matrix chain multiplication, palindrome partitioning, optimal play in the coin row game, stock trading with two transactions, longest increasing subsequence |
| Stacks and queues | Largest rectangle in a histogram, sum of subarray minimums, trapping rain water, sliding window maximum, shortest subarray with sum at least 7 |
| Range queries | Fenwick tree, segment tree, split array largest sum |
| Sorting and selection | Heap sort, counting inversions with merge sort, quickselect |
| String algorithms | KMP, Z algorithm, Manacher’s odd palindrome radii |

- The new examples use up to seven integers so each position stays visible. The string lessons use digits as symbols. The input box shows each lesson’s limits. KMP looks for the fixed pattern 1, 2, 1.
- `src/lib/trace/advanced/` contains the algorithms, their limits in `programs.ts`, and the chapters and questions in `topics.json`. The worker runs compiled functions. `record.ts` copies the cells, pointers and relevant local values at each instrumented statement.
- `scripts/advanced-lessons.ts` reads the teaching statements and their comments for the code panel. Keep one statement or group per annotated line, and put the matching `show` call on the next line. The build checks the recorded line numbers. Run `npm run lessons:build` to refresh the saved examples.
- `src/lib/player/diagrams/` builds the main 3D picture for every advanced lesson from its `data.view` (charts, trees, tables, sequences), and `src/components/three/DiagramPart.tsx` draws marks, edges, bands, water, coins and balloons. `WorkingValues.tsx` shows the latest recorded working row, stack or output. `ArrayPart.tsx` is still used for the basic array lessons.
- The same visual choice is kept when the learner changes the array input in Simulate, and the first reading step shows the opening diagram instead of falling back to plain array boxes.
- Interactive visuals: hovering or tapping any value, bar, coin or balloon lifts it, glows with a close-fitting halo and highlights the lines and ranges connected to it; clicking pins the highlight and opens a floating **Node details** popup (`NodePopup.tsx`) showing the value, index, role, state, view title, current step, code line, line explanation, array and working variables/pointers. Close it with ×, Esc or by clicking the node again. Circles are slightly larger than the value labels, and working-row updates animate smoothly instead of jumping.
- Full screen view: the **⛶ Full screen** button over the Simulate stage opens a full-screen layout with the large 3D scene, the running-flow/memory panel, the playback controls and the code panel side by side. Exit with the button or Esc; the browser’s native fullscreen is used when available, with a fixed overlay as fallback.
- `StepTimeline.tsx` replaces the plain range slider: a smooth filled track with a draggable thumb, clickable markers for the main scene changes, a hover tooltip and a live step bubble. It supports drag scrubbing plus arrow, Page Up/Down, Home and End keys. `PlayerControls.tsx` also shows the current step type and completion percentage.
- `LibraryView.tsx` filters the list. `LessonThumbnail.tsx` picks the 3D preview for the three basic lessons, or `thumb-art.tsx` for a small 2D picture of each advanced lesson’s own view (rising graph, heap tree, rain bars, window frame, matching strings, grid, balloons and so on). `src/lib/practice/generate.ts` checks the answers against positions in the saved example.

| Advanced visual | Used by |
| --- | --- |
| Rising graph with connected points | Longest increasing subsequence |
| Animated binary tree | Heap sort |
| Buildings with water filling between them | Trapping rain water |
| Histogram with the best rectangle | Largest rectangle |
| Movable transparent window | Sliding window maximum |
| Second sliced/highlighted bar view | Shortest subarray, split array, quickselect, subarray minimums, merge inversions |
| Hierarchical tree with highlighted nodes | Segment tree, Fenwick tree |
| Two sliding rows with matching characters | KMP, Z algorithm, Manacher |
| Calculation grid | Matrix chain multiplication, palindrome partitioning |
| Price line chart with Buy/Sell markers | Stock trading with two transactions |
| Coins taken from either end | Optimal game strategy |
| Balloons popping in order | Burst balloons |
| People walking to a ticket counter | Queue ticket counter |
| Recursive call tree and stack | Factorial |
- Custom array runs stay in the browser. Clicking a cell shows its recorded values and explanation. The full Ask panel and practice questions use the saved example. Support for longer inputs and arbitrary text patterns remains future work.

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
       one movement at the chosen speed so the call / token / highlight animation plays again

  ASK ABOUT THIS MOMENT  (click a call block, array cell or queue person)
    -> SimulatePlayer turns the click into a pick:
       { kind: "call", id } | { kind: "cell", index } | { kind: "queue", label }
    -> AskPanel appears: "Selected: fact(2)" + "Why is this here?" input + Ask
    -> POST /api/ai/ask { topic, stepIndex, walkthrough, pick, question }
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
| `src/app/page.tsx` + `src/components/home/HomeClient.tsx` + `HomeSearch.tsx` | Home | Top nav, search box, chips, local matching, AI generation request, friendly suggestions, live 3D demo | ✅ A5/A6 |
| `src/components/nav/AppNav.tsx` | Primary nav | Home · Library · Profile links; highlights the current page via `usePathname` | ✅ New |
| `src/app/profile/page.tsx` | Profile page | Shows the lesson catalog and local learner profile | ✅ New |
| `src/app/library/page.tsx` + `src/components/library/LibraryView.tsx` | Topic library | Top nav, cards grouped by category, filters, AI-generated tag, completed mark | ✅ A5 |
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
| `src/lib/trace/verified-lessons.ts` | Lesson builders | Builds the three beginner lesson files from real code traces | ✅ A4 |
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
| `src/components/player/InputBox.tsx` + `CodePanel.tsx` + `CallInspector.tsx` | Input, code, inspect | Change input, read any line and inspect a selected call | ✅ A3/A4 |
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
| `scripts/build-lessons.ts` | Lesson generator | `npm run lessons:build` writes all 23 lesson JSON files from real code runs | ✅ A4 |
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

### Homepage factorial walkthrough

HomePreview.tsx uses the verified factorial(4) trace for the captions and call stack.
It holds the full stack for one extra step before the first return. HomePreviewCanvas.tsx
follows the running call down and back up. The preview takes up 56% of the desktop content grid and fits the content width on phones. It plays automatically and loops
after the final answer. The caption and stack stay visible without buttons or links.
Reduced motion skips animated transitions. The full Simulate player keeps its controls.
The blocks and stack both use fact(n), matching the lesson code.

### Shared light theme

- `src/app/layout.tsx` adds the same brand and Home, Library and Profile links on every page. `src/app/globals.css` defines the light background, blue controls, cards, scene labels and small-screen layout. The fixed-height desktop simulation rule ignores hidden previous routes that Next.js keeps in the page, so returning to the Library or Home always scrolls normally without a reload.
- `LibraryView.tsx` groups the lesson cards by category. `LessonHeader.tsx` shows which lesson page is open, its review status and links to Explain, Simulate and Practice. The Back to Library button always opens `/library`, even when you opened a lesson directly.
- `SimulateScene.tsx` lets the light background show through the canvas and uses a pale grid and soft shadows. It waits for the canvas to connect before showing its labels. The call legend appears on recursion scenes only. The lesson steps and playback rules are unchanged.

### Browser titles, icons and shared links

- `src/app/layout.tsx` sets the site name and home title. `src/lib/metadata.ts` builds page descriptions, titles and link previews. Each lesson tab shows the lesson name and its mode.
- `src/app/icon.svg` and `favicon.ico` supply the stacked cube for browsers. `apple-icon.png` is the phone home screen icon. `public/concept3d.png` is the large image for shared links.
- Vercel supplies the site address automatically. For a different host, set `SITE_URL` to the full public address before building so shared images and canonical links point to the live site.

### Learner profile

- `src/components/profile/ProfileView.tsx` shows real progress and lets you bookmark lessons. Finish a simulation or practice session to mark a lesson complete.
- `ProfileEditor.tsx` edits your name, bio and robot color. `ProfileArt.tsx` draws the avatar and cover. `profile.module.css` handles the phone, tablet and desktop layouts.
- `useProfile.ts` stores edits and bookmarks in this browser. `src/lib/profile.ts` checks stored values and suggests an unfinished bookmark first, then factorial or another unfinished lesson.
- Clearing browser data removes the profile and progress. Accounts and syncing between devices are still planned for a later version.

### Following an item through a lesson

- `src/lib/player/journey.ts` measures the whole trace, including the start, result, stack, entry and counter positions. `SimulateScene.tsx` fits those positions on screen and limits automatic camera movement. You can still rotate or zoom manually.
- `useStepClock.ts` shares the time for each move. `CallNode.tsx` moves a new call from its parent. `CallStack.tsx` carries a copy onto the stack and back out when it finishes. A dotted arrow shows which way the frame travels. `ReturnToken.tsx` then moves the answer to the caller or final result.
- `QueuePart.tsx` moves people from Entry to the line and on to the counter. `ArrayPart.tsx` slides search pointers between cells and moves values when a sorting step swaps them.
- `Arrow.tsx` draws moving dots in 3D. `journey.ts` samples the same curves followed by stack frames, answers, queue entries and array swaps. The dots stop when each move finishes.
- `ExplainPlayer.tsx` plays the steps between chapters when moving forward and shows the current event text. The stack chapter holds the full factorial stack before any calls return. Going back or seeking directly shows the selected trace step. Reduced motion shows the end positions immediately.
