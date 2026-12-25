# Concept3D — 3D concept and DSA visual learning platform

Type any concept or DSA problem and get an interactive 3D lesson: an explanation you can rotate,
then an example you can run step by step.

> **Status:** pivoted from the earlier PICO/Kotlin prototype to a web app (Next.js + TypeScript +
> three.js). The old PICO app, Python service, Scene DSL and MkDocs site have been removed. The
> next task is **Step A1** in [PLAN.md](PLAN.md).

- **PRD (source of truth):** [PRD 3D concept and DSA visual learning platform.md](PRD%203D%20concept%20and%20DSA%20visual%20learning%20platform.md)
- **Build plan:** [PLAN.md](PLAN.md)
- **Agent / contributor rules:** [AGENTS.md](AGENTS.md)

## What it does

- **Home** — type a concept or click an example chip.
- **Explain** — a guided 3D explanation in short chapters you can rotate and zoom.
- **Simulate** — run your own input step by step: play, pause, step forward/back, change input,
  click any item to inspect it.
- **Practice** — short questions answered by clicking the 3D scene.
- **AI search box** — any concept gets a lesson marked *AI-generated*; DSA lessons use traces
  recorded from real executed code.

## Core rule

The AI never writes fresh 3D code. It returns a **lesson file** (JSON: text, components, trace).
One fixed 3D component library (blocks, stack, tree, arrows, moving tokens) and one player render
every lesson.

## Tech stack

| Part | Choice |
|---|---|
| App | Next.js + TypeScript |
| 3D | three.js with React Three Fiber and drei |
| Animation | GSAP or react-spring |
| State | Zustand |
| Code editor | Monaco (version 3) |
| Running code | JavaScript in a Web Worker (Python later with Pyodide) |
| AI | Any LLM API returning structured JSON (server-side, schema-validated) |
| Database and login | Supabase (version 2) |
| Hosting | Vercel |

## Current status

- [x] Repo pivoted to the Concept3D track; old prototype removed; concept notes salvaged into
  `content/knowledge/concepts.json`
- [ ] Step A1: create the Next.js project, show a rotating 3D block, deploy
- [ ] Steps A2–A8: see [PLAN.md](PLAN.md)

## Hackathon

ConstructEd 2026 · deadline **29 December 2026, 11:15 AM IST**.
