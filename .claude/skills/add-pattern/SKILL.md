---
name: add-pattern
description: Scaffold and register a new orchestration pattern in this workshop repo. Use when the user wants to add, create, or build a new pattern/example graph.
---

# Add a new orchestration pattern

Every pattern is one file in `src/patterns/` exporting a `Pattern` (see `src/patterns/types.ts`). The runner and visualizer discover it through the registry — nothing else to wire.

## Conventions (all of them matter)

1. **State**: `Annotation.Root({...})` with at least `input: Annotation<string>` and `output: Annotation<string>`. The CLI and visualizer read `output` as the deliverable.
2. **Node names must not equal state keys** — LangGraph throws at build time. Use verbs for nodes, nouns for state.
3. Any state key written by **parallel branches needs a reducer** (`{ reducer: (a, b) => a.concat(b), default: () => [] }`).
4. Get the LLM from `llm()` in `src/model.ts` — never construct `ChatAnthropic` directly.
5. Loops need a **guard** (iteration counter in state) so the graph always terminates.
6. Comment the file like the existing ones: a header block (WHAT / WHEN TO USE / KEY LANGGRAPH IDEAS) — the comments are workshop material.

## Steps

1. Create `src/patterns/NN-name.ts` (next free number). Template:

```ts
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { llm } from "../model";
import type { Pattern } from "./types";

const State = Annotation.Root({
  input: Annotation<string>,
  output: Annotation<string>,
});

async function work(state: typeof State.State) {
  const res = await llm().invoke(`...: ${state.input}`);
  return { output: res.content as string };
}

const graph = new StateGraph(State)
  .addNode("work", work)
  .addEdge(START, "work")
  .addEdge("work", END)
  .compile();

export default {
  id: "NN-name",
  name: "Human name",
  emoji: "✨",
  summary: "One paragraph: what it is, when to reach for it.",
  teaches: ["concept", "concept"],
  defaultInput: "A default input that demos well",
  graph,
} satisfies Pattern;
```

2. Register it in `src/patterns/index.ts` (import + append to the `patterns` array, keep teaching order).
3. Verify:
   - `npm run typecheck`
   - `npx tsx -e "import { patterns } from './src/patterns/index.ts'; patterns.forEach(p => p.graph.getGraph().drawMermaid())"` — catches graph-build errors (name collisions, dangling nodes) without an API key.
   - `npm run viz` → the pattern appears in the sidebar with a correct diagram.
4. If the pattern deserves an exercise, add one to `WORKSHOP.md`.
