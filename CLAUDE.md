# Multi-agent orchestration workshop (LangGraph.js + Claude)

Teaching repo: six orchestration patterns in `src/patterns/`, ordered simple → advanced, plus a zero-dependency visualizer (`src/server.ts` + `public/index.html`).

## Conventions (enforced by the runner/visualizer)

- Pattern state always has `input: string` and ends with `output: string` set.
- Node names are verbs and must not equal state keys (LangGraph throws).
- All LLMs come from `llm()` in `src/model.ts` — never construct `ChatAnthropic` elsewhere.
- Parallel-written state keys need reducers; loops need guards in state.
- New patterns: one file in `src/patterns/`, registered in `src/patterns/index.ts` — use the `add-pattern` skill.
- Header comments (WHAT / WHEN TO USE / KEY LANGGRAPH IDEAS) are workshop material — keep them accurate when editing.

## Verify changes

```sh
npm run typecheck
npx tsx -e "import { patterns } from './src/patterns/index.ts'; patterns.forEach(p => p.graph.getGraph().drawMermaid())"  # graph build check, no API key needed
npm run viz   # visual check on http://localhost:3000
```

Skills available: `add-pattern`, `explain-pattern`, `langgraph-debug`.
