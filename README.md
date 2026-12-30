# Concept3D

**See how algorithms think.** An interactive 3D platform for learning concepts and DSA, one step at a time.

## The problem

Recursion, dynamic programming and string algorithms are hard to picture. Textbooks show static diagrams, and videos can't respond to your own input. Students end up memorizing code without seeing what it does.

## Our solution

Concept3D turns each topic into a lesson you can explore:

1. **Explain:** a guided, chapter-by-chapter 3D walkthrough you can rotate and zoom.
2. **Simulate:** run the algorithm step by step, with the current line of code highlighted and explained.
3. **Practice:** answer questions about the example and replay steps from its trace.

The traces in the built-in lessons are recorded from real executed code, so the animation matches what the program does.

## Features

- **23 built-in lessons:** factorial, binary search, a ticket counter queue and 20 advanced topics
- **Playback controls:** play, pause, step forward and back, timeline scrubbing, speed and full screen
- **Your own input:** change the values and the code runs again in a Web Worker
- **Click to inspect:** select items in the scene to see their values and role
- **Predict mode:** guess the next step before it happens
- **Find my mistake:** get a hint for the current step and replay it
- **Ask about this moment:** click a call, array cell or person in the queue and ask about it
- **Library and profile:** filter lessons, bookmark them and track progress in your browser

## Advanced topics

| Category | Lessons |
| --- | --- |
| Dynamic programming | Burst balloons, matrix chain multiplication, palindrome partitioning, coin row game, stock trading (two transactions), longest increasing subsequence |
| Stacks and queues | Largest rectangle in histogram, sum of subarray minimums, trapping rain water, sliding window maximum, shortest subarray with sum at least 7 |
| Range queries | Fenwick tree, segment tree, split array largest sum |
| Sorting and selection | Heap sort, count inversions, quickselect |
| String algorithms | KMP, Z algorithm, Manacher's algorithm |

## How it works

```mermaid
flowchart LR
    A[Algorithm code] --> B[Recorded trace]
    B --> C[Lesson JSON]
    C --> D[Schema check]
    D --> E[Player]
    E --> F[3D scene]
```

A lesson is **data, not 3D code**. One shared viewer renders the lessons, and each file is validated before it is shown.

## Tech stack

- **App:** Next.js, React, TypeScript
- **3D:** three.js, React Three Fiber, drei
- **State:** Zustand
- **Validation:** Zod
- **Testing:** Vitest
- **Code execution:** Web Workers

## Getting started

```bash
git clone https://github.com/AbhiGurjar0/ConstructEd.git
cd ConstructEd
npm install
npm run dev
```

Open `http://localhost:3000`. No API key is needed for the built-in lessons.

| Command | Purpose |
| --- | --- |
| `npm test` | Run tests |
| `npm run typecheck` | Check types |
| `npm run lint` | Lint the code |
| `npm run build` | Production build |
| `npm run lessons:build` | Regenerate lesson files |

## Roadmap

- [ ] **AI lesson generation:** type any concept and get a new 3D lesson, clearly labelled *AI-generated*
- [ ] **AI tutor:** richer answers for "Ask about this moment" and "Find my mistake"
- [ ] More recursion and DSA topics
- [ ] Accounts and synced progress
- [ ] Paste your own code and visualize it

> **Current status:** AI features are not enabled in this submission. The built-in lessons and study tools run without them.

## Team

- [AbhiGurjar0](https://github.com/AbhiGurjar0)
