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

Installed versions (Dec 2026): Next.js 16.5.3, React 19.3.1, three 0.188, @react-three/fiber 9.8,
@react-three/drei 10.7, Zustand 5.1, Zod 4.6, GSAP 3.15.

## 4. Repository layout (current)

```text
src/app/                  Next.js App Router: Home, /library, /explain/[topic], /simulate/[topic],
                          /practice/[topic], /api/lessons/resolve, /api/ai/mistake, /api/ai/ask
src/components/home/      HomeSearch.tsx (topic matching, AI generation, suggestions)
src/components/library/   LibraryView, LessonThumbnail, ThumbnailScene, thumb-kind
src/components/explain/   ExplainPlayer.tsx (chapters + camera focus)
src/components/practice/  PracticePlayer.tsx (click-to-answer + replay)
src/components/three/     reusable 3D parts (CallTree, CallNode, CallStack, ReturnToken, Arrow,
                          ArrayPart, QueuePart, RotatingBlock, Scene, SceneView)
src/components/player/    player UI (SimulatePlayer, SimulateScene, PlayerControls, InputBox,
                          CodePanel, CallInspector, AskPanel, usePlayerTicker)
src/store/player.ts       Zustand player store (step, playing, speed, input, follow, camera)
src/lib/ai/               server-side AI pipeline: llm.ts, prompt.ts, resolve.ts, mistake.ts,
                          ask.ts, rate-limit.ts, types.ts + tests (never imported into browser
                          except pure types)
src/lib/lesson/           schema, integrity checks, loader (verified + generated dirs), input
                          parsing, summary, catalog, search, explain mapping, store.ts
                          (save generated lessons), all + tests; load/catalog/store are server-only
src/lib/player/           derive.ts / deriveArray.ts / deriveQueue.ts (scene brains), colors,
                          format, predict.ts (Predict mode questions) + tests
src/lib/practice/         generate.ts (practice questions from trace) + types
src/lib/progress.ts       localStorage completed-topic mark (client only)
src/lib/trace/            tracer.ts, runners.ts (real code), verified-lessons.ts, useTraceRunner
src/workers/              trace.worker.ts (Web Worker: runs instrumented code, 2 s timeout)
scripts/build-lessons.ts  npm run lessons:build (regenerate verified lesson JSON from code traces)
content/knowledge/        curated concept notes (AI grounding)
content/lessons/          verified lesson JSON: factorial, binary-search, queue-ticket-counter
data/generated-lessons/   saved AI lessons at runtime (gitignored)
PRD ...md                 product source of truth
PLAN.md                   step-by-step build plan
HOW_IT_WORKS.md           plain-language living guide (update after every step)
```

## 5. Working rules

- Follow the step order in `PLAN.md`. Work on one step at a time and tick checkboxes as they land.
- Do not add a new 3D component unless an existing one (blocks, stack, tree, arrows, tokens)
  cannot show the idea.
- Keep lesson JSON the single contract between content, AI and the player.
- Prefer small, typed modules; keep the player deterministic for a given trace.
- Next.js 16: 3D components need `"use client"`; the WebGL canvas is client-only via
  `next/dynamic` with `ssr: false`.
- **After every change, update `HOW_IT_WORKS.md`** in simple English: what is done, what is left, and
  which file is responsible for which feature. Keep it readable by anyone new to the project.
- Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` before marking a step done.
- Never commit `.env`, keys, `node_modules/`, or `.next/`.

## Next.js 16 agent notes

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
