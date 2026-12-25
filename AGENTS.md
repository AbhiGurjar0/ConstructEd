# AGENTS.md — Concept3D

Read the PRD and build plan before changing anything:

- [PRD 3D concept and DSA visual learning platform.md](PRD%203D%20concept%20and%20DSA%20visual%20learning%20platform.md) — product source of truth
- [PLAN.md](PLAN.md) — numbered steps and current checkboxes

## 1. Project snapshot

**Concept3D** is a web app for learning concepts and DSA visually in 3D. A learner types a concept,
gets a guided 3D explanation, then runs an example step by step. It targets the ConstructEd 2026
hackathon (deadline **29 Dec 2026, 11:15 AM IST**) and is a desktop + phone-browser website.
No mobile app and no VR at this stage.

## 2. Hard constraints

- **The AI never writes fresh 3D code.** It returns a **lesson file** (JSON) with explanation text,
  component choices, and a `trace` of steps. A fixed component library renders it.
- **DSA traces come from running real code** (instrumented JavaScript in a Web Worker), never from
  the AI's guess.
- **Validate every lesson file** against the schema before playing or saving. AI-generated lessons
  are labelled "AI-generated" and saved so they are generated only once.
- **AI keys stay server-side** (Next.js API routes / environment variables, never in the browser).
- **Never run user code on the server.** User code runs in a Web Worker with a time limit.
- **Input limits** for simulations (e.g. factorial n ≤ 10, Fibonacci n ≤ 7).
- **Every step has text, and colour is never the only signal.**
- **Not in the MVP:** mobile app, VR, voice narration, social features, payments.
- All UI copy, code comments and docs in English.

## 3. Tech stack

Next.js + TypeScript · three.js + React Three Fiber + drei · GSAP or react-spring · Zustand ·
Zod · Monaco (version 3) · Web Worker code runner (Pyodide later) · Supabase (version 2) ·
Vercel.

## 4. Repository layout (target)

```text
app/                      Next.js App Router pages + API routes
content/knowledge/        curated concept notes (AI grounding)
content/lessons/          verified lesson JSON files
src/lib/lesson/           lesson-file schema + validation
src/lib/trace/            instrumented functions + trace recorder
src/store/                Zustand player store
src/components/three/     reusable 3D parts
src/components/player/    controls, timeline, code panel
workers/                  Web Worker trace runner
PRD ...md                 product source of truth
PLAN.md                   step-by-step build plan
```

## 5. Working rules

- Follow the step order in `PLAN.md`. Work on one step at a time and tick checkboxes as they land.
- Do not add a new 3D component unless an existing one (blocks, stack, tree, arrows, tokens)
  cannot show the idea.
- Keep lesson JSON the single contract between content, AI and the player.
- Prefer small, typed modules; keep the player deterministic for a given trace.
- Run the relevant checks before marking a step done (`npm run build`, `npm test`, `npm run lint`
  once the project exists).
- Never commit `.env`, keys, `node_modules/`, or `.next/`.
