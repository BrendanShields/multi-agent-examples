---
name: langgraph-debug
description: Diagnose common LangGraph.js errors in this repo — concurrent update errors, recursion limits, graph build failures, auth failures. Use when a pattern crashes, hangs, or throws.
---

# Debugging LangGraph in this repo

Check the symptom table first — workshop attendees hit the same six failures.

| Symptom | Cause | Fix |
|---|---|---|
| `INVALID_CONCURRENT_GRAPH_UPDATE` | Parallel branches wrote the same state key that has no reducer | Add `Annotation<T[]>({ reducer: (a,b) => a.concat(b), default: () => [] })` — see `03-parallel.ts` |
| `GraphRecursionError` / hits recursion limit | A cycle with no working exit condition | Add/fix a loop guard in state (see `iterations` in `05-evaluator.ts`, `MAX_AGENT_TURNS` in `06-supervisor.ts`) |
| `X is already being used as a state attribute` (at startup) | Node name equals a state key | Rename the node (verbs) or the key (nouns) |
| `401` / `authentication_error` | `ANTHROPIC_API_KEY` missing or wrong | `cp .env.example .env`, add the key, restart. Key comes from `.env` via `src/env.ts` |
| Node "ran" but state didn't change | Node returned the wrong shape | Nodes must return a **partial state object** (`{ output: "..." }`), not a bare string |
| Worker got `undefined` payload (pattern 04) | `Send("worker", payload)` shape doesn't match what the worker reads | The worker receives the Send payload as its whole argument — keep shapes in sync |

## Inspection tools (cheapest first)

1. **Draw the graph without running it** (no API key needed — catches build errors):
   ```sh
   npx tsx -e "import { patterns } from './src/patterns/index.ts'; console.log(patterns.find(p => p.id.startsWith('04')).graph.getGraph().drawMermaid())"
   ```
2. **Stream every node update**: `npm start <id>` already uses `streamMode: "updates"` and prints each node's return value — read the last update before the crash.
3. **Watch it live**: `npm run viz` — the execution log shows each node's exact output; the failing node is the last lit one.
4. For deeper tracing swap `streamMode: "updates"` to `"debug"` in `src/run.ts` temporarily.

## Repo invariants worth checking

- Every pattern sets `state.output` (string) before reaching `END` — runner/visualizer depend on it.
- All LLM construction goes through `llm()` in `src/model.ts`.
- `.env` is loaded by `src/env.ts` (imported by `src/model.ts`) — no dotenv package.
