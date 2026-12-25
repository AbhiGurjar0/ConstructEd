# PRD: 3D concept and DSA visual learning platform

Dec 25, 2026 · @Abhi

## Summary, problem and goals

A learner types any concept or DSA problem and gets an interactive 3D lesson: an explanation they can rotate, then an example they can run step by step. Working name in this PRD: **Concept3D**.

**Platform:** Concept3D is a website for now, used in desktop and phone browsers. A mobile app is not planned for this stage.

**Problem.** Learners read recursion, trees or dynamic programming as static text and code. They must imagine the moving parts themselves, and many get stuck there.

**Goals**

- Close the imagination gap: every step of a process is visible in 3D.
- Make learning faster: understand a concept in one sitting of 10–15 minutes.
- Put the learner in control: play, pause, step forward, step back, change the input.
- Never teach something wrong: what is shown must match what the code really does.

**What exists today.** [Python Tutor](https://pythontutor.com/) steps through code and draws stack frames and data structures. [VisuAlgo](https://visualgo.net/) animates data structures and algorithms with your own input. Some [student research projects](https://www.ijert.org/dsa-logic-visualizer-an-interactive-3d-platform-for-data-structures-and-algorithm-visualization-ijertv15is061023) already try 3D. So “3D animation” alone is not enough to stand out.

**Our difference:** type any concept in plain words, get a guided 3D explanation plus a simulation on your own example, in one place.

## Users, core approach and MVP scope

The first users are college students and interview candidates learning DSA. School students and teachers can come later.

**The most important design rule: the AI does not write fresh 3D code for each request.** Generated three.js code often breaks, looks different every time and can show wrong logic. Instead:

1. You build a small library of 3D components once: array, stack, call tree, linked list, graph.
2. The AI returns a **lesson file** (JSON): explanation text, which components to use and what happens at each step.
3. For DSA, the steps come from **running the code**, not from the AI’s guess.
4. Your player turns the lesson file into 3D.

| Stage | What it covers | What the user can type |
| --- | --- | --- |
| MVP (version 1) | Recursion: factorial, Fibonacci, sum of array, reverse string, power, Tower of Hanoi, binary search, merge sort, permutations, subsets | Pick a topic, change the input |
| Version 2 | Arrays, stack, queue, linked list, sorting, binary trees | Type a concept or problem in plain words |
| Version 3 | Graphs, dynamic programming, heaps, pasted code | Paste own solution and watch it run |
| Later | Physics, math, operating systems, networking | Any concept, with new components per subject |

**Not in the MVP:** mobile app, VR, voice narration, social features and payments. “Any concept” lessons are in the hackathon version, marked AI-generated.

## User flow and pages

The main path is: Home → Explain → Simulate → Practice. The MVP needs pages 1–4 and 7; the others come in later versions.

### 1. Home

- **On the page:** headline, one large search box (“What do you want to understand?”), example chips (Factorial, Tower of Hanoi, Merge sort), one live 3D demo.
- **User does:** types a concept or clicks a chip.
- **You build:** search, topic matching, a friendly “not supported yet” message with suggestions.

### 2. Topic library

- **On the page:** cards grouped by category, with difficulty and a 3D thumbnail.
- **User does:** filters and opens a topic.
- **You build:** topic list, filters, “completed” mark.

### 3. Explain (the concept in 3D)

- **On the page:** large 3D scene, side panel with short chapter text, chapter list, player controls.
- **Chapters:** the idea in real life → the parts (base case, recursive case) → how calls stack up → how values return → common mistakes.
- **User does:** rotates, zooms, moves between chapters.
- **Exit button:** “Simulate an example”.

### 4. Simulate (run an example)

- **On the page:** input box (for example n = 5), code panel with the current line highlighted, 3D call tree, call stack, variables, one-line “what is happening now”.
- **User does:** play, pause, step, go back, change speed or input, click a node to inspect that call.
- **You build:** trace generator, player, input limits (factorial n ≤ 10, Fibonacci n ≤ 7).

### 5. DSA problem (version 2)

- **On the page:** problem statement, brute-force and optimal approach tabs, hints, a simulation for each approach.
- **User does:** reads, takes hints one by one, compares approaches.

### 6. My code (version 3)

- **On the page:** code editor, input box, Run button, the same 3D player.
- **User does:** pastes a solution and watches where it goes wrong.

### 7. Practice

- **On the page:** 3–5 questions per topic, such as “which call returns next?”, answered by clicking a node.
- **User does:** answers and replays the step they missed.

### 8. Sign in and dashboard (version 2)

- **On the page:** recent topics, progress, saved simulations.
- **User does:** continues where they stopped. Lessons work without an account.

## Player controls and feature requirements

The player is the heart of the product, and every lesson uses the same one.

| Control | What it does | Priority |
| --- | --- | --- |
| Play / Pause | Stops at any point in the process | Must |
| Step forward / back | Moves one event at a time | Must |
| Timeline slider | Jumps to any step | Must |
| Speed | 0.5×, 1×, 2× | Must |
| Restart | Returns to step 1 | Must |
| Rotate, zoom, pan | 360° view of the scene | Must |
| Reset camera and follow mode | Keeps the active item in view | Must |
| Change input | Rebuilds the simulation on new values | Must |
| Click an item | Shows that call’s values and parent | Should |
| Predict mode | Pauses and asks what happens next | Should |
| Share link | Opens the same topic, input and step | Could |

**What recursion looks like in 3D**

- Each call is a block that drops into a growing tree.
- The active call glows; waiting calls are dimmed.
- The base case has its own colour and label.
- Return values travel upward as moving tokens.
- A side stack rises and falls in step with the tree.

**Quality requirements**

- A prepared lesson opens in under 3 seconds; a newly generated one in under 30 seconds.
- Animation stays smooth (about 60 fps on a normal laptop).
- Works on phone browsers with simpler effects.
- Every step also has text, and colour is never the only signal.

## Hackathon version and winning features

The ConstructEd 2026 entry adds these features to the core idea. The deadline is 29 December, 11:15 AM India time ([hackathon page](https://constructed-2026.devpost.com/)).

**Pitch:** “Type any concept, see it in 3D, and test whether you really understood it.”

| Feature | What the learner gets | Page | Priority |
| --- | --- | --- | --- |
| Predict mode | Lesson pauses and asks what happens next | Explain, Simulate | Must |
| Mistake finder | AI names the likely misunderstanding and replays that step | Simulate | Must |
| Ask about this moment | Click a block and ask why it is there | Simulate | Must |
| Change and compare | New inputs, or brute force beside optimal | Simulate | Should |
| AI search box | Type any concept and get a lesson marked “AI-generated” | Home | Must |
| Three verified lessons | Recursion, binary search, queue at a ticket counter | Library | Must |
| Fly into the call | Camera moves into a recursive call | Simulate | Could |
| Student test | Short quiz before and after with 5–10 students | Submission | Must |

**Any concept:** the AI builds lessons from five general 3D parts: blocks, stack, tree, arrows and moving tokens.

**Build order**

1. 3D parts and player
2. Three verified lessons
3. AI search box
4. Predict mode, mistake finder and ask about this moment
5. Student test, demo video and write-up

If time runs short, drop compare and the camera effect first.

## Tech stack, AI pipeline and data

Use one JavaScript/TypeScript codebase so a small team can move fast.

![Diagram: A saved lesson plays at once; a new one is built and checked first (lesson pipeline · saved and new lessons)](images/chart-39b79dcd27422c30.png)

+ User types concept
+ AI matches topic
+ Saved?
+ 3D player (highlighted)
+ AI writes text and picks components
+ Run code to record the steps
+ Check the lesson file and save it
+ User types concept → AI matches topic
+ AI matches topic → Saved?
+ Saved? → 3D player: yes
+ Saved? → AI writes text and picks components: no
+ AI writes text and picks components → Run code to record the steps
+ Run code to record the steps → Check the lesson file and save it
+ Check the lesson file and save it → 3D player

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js + TypeScript | Pages and API in one project |
| 3D | three.js with React Three Fiber and drei | Scenes as reusable React components |
| Animation | GSAP or react-spring | Smooth moves between steps |
| State | Zustand | Holds current step, speed, input |
| Code editor | Monaco | Familiar editor with line highlight |
| Running code | JavaScript in a Web Worker; Python later with Pyodide | Runs in the browser with a time limit |
| AI | Any LLM API that returns structured JSON | Writes explanations and lesson files |
| Database and login | Supabase (Postgres) | Lessons, users, progress |
| Hosting | Vercel | Simple deploys |

**Lesson file example**

```json
{
  "topic": "factorial",
  "components": ["callTree", "callStack"],
  "chapters": [{ "title": "Base case", "text": "Stop when n is 1." }],
  "trace": [
    { "type": "call", "id": 1, "parent": null, "args": [3], "line": 1 },
    { "type": "call", "id": 2, "parent": 1, "args": [2], "line": 3 },
    { "type": "return", "id": 2, "value": 2, "line": 3 }
  ]
}
```

Because all steps are saved in `trace`, pause and step back are easy: the player only changes the step number.

**Database tables:** topics, lessons (the JSON plus version and review status), users, progress, quiz\_questions, feedback.

**Safety rules:** never run user code on your server in the MVP, stop loops after a time limit, keep the AI key server-side, validate every AI response against the schema, and limit requests per user. Save each generated lesson so it is paid for only once.

## Step-by-step build plan

This is the longer-term plan; the hackathon follows the build order above. Build one perfect recursion lesson first, and add AI only after the player works. The durations are rough estimates for one developer working part-time.

### Step 1: Setup (2–3 days)

- [ ] Create the Next.js project and add React Three Fiber
- [ ] Show one rotating block with camera controls
- [ ] Deploy it

### Step 2: Factorial by hand (1 week)

- [ ] Write the factorial trace as a JSON file yourself
- [ ] Build the call tree and call stack components
- [ ] Done when the whole run plays in 3D

### Step 3: Player controls (1 week)

- [ ] Play, pause, step, back, slider, speed, restart
- [ ] Code line highlight and step description
- [ ] Done when you can stop and rewind at any step

### Step 4: Real traces from code (1–2 weeks)

- [ ] Instrument the recursion functions and run them in a Web Worker
- [ ] Accept user input with limits
- [ ] Add the other recursion topics, including array and tower components

### Step 5: Explain page and Home (1–2 weeks)

- [ ] Chapters with camera movement and text
- [ ] Home page with search and topic chips

### Step 6: Test with 10 learners (1 week)

- [ ] Watch them learn one topic without your help
- [ ] Fix whatever confused them before adding anything

### Step 7: Add AI (2 weeks)

- [ ] Match typed questions to supported topics
- [ ] Generate chapter text and lesson files against the schema
- [ ] Review generated lessons before marking them trusted

### Step 8: Grow (after the MVP)

- [ ] Practice page, accounts and progress
- [ ] New components: linked list, tree, queue, graph, DP table
- [ ] DSA problem page, then paste-your-code

## Metrics, risks and open questions

The key test is whether learners understand better than with text alone. Targets below are starting proposals.

| Metric | Target |
| --- | --- |
| Learners who can trace a new recursive call after one lesson | 7 of 10 |
| Visitors who start a simulation | 60% |
| Simulations played to the end | 50% |
| Users who return within a week | 25% |

| Risk | How to handle it |
| --- | --- |
| AI explains something wrongly | Traces from real code, review lessons, “report error” button |
| 3D looks impressive but confuses | Fixed camera presets, little decoration, test early |
| Trees grow too large | Input limits and collapsible branches |
| “Any concept” is too wide | Say clearly what is supported and grow subject by subject |
| AI cost rises | Save and reuse lessons |

**Open questions**

- [ ] Who is the first user: college DSA students or interview candidates?
- [ ] Which code language do learners want first: JavaScript, Python, Java or C++?
- [ ] English only, or also Hindi and other languages?
- [ ] Free, paid, or free with a paid tier?
