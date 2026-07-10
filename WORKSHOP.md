# Workshop: Multi-Agent Orchestration with LangGraph.js

~2.5h hands-on. Everyone needs: Node ≥ 20, an Anthropic API key, and setup done (`README.md`).

## Agenda

| Time | Block |
|------|-------|
| 0:00 | Why graphs? LLM apps = state + steps + control flow |
| 0:15 | **Part 1 — Workflows** (01 sequential, 02 routing, 03 parallel): *code* owns the control flow |
| 1:00 | **Part 2 — Agentic patterns** (04 orchestrator, 05 evaluator, 06 supervisor): the *model* owns the control flow |
| 1:50 | Exercises (below) — pick your level |
| 2:20 | Wrap-up: which pattern for which problem; failure modes; cost/latency trade-offs |

Demo loop for every pattern: open it in the visualizer (`npm run viz`), read the graph, predict what will light up, hit **Run**, then read the code.

## Exercises

Each exercise touches the one concept its pattern teaches. Verify with `npm run typecheck`, then watch your change run in the visualizer.

### 01 — Sequential ⛓️
Add a fourth node `critique` between `write` and `polish` that lists the draft's two weakest sentences, and make `polish` use that critique. *(Concept: threading new state keys through a chain.)*

### 02 — Routing 🔀
Add a fourth category `cancellation` with its own specialist that always offers a 20% retention discount. Don't forget the classifier's enum, the conditional edge list, and the edge to END. *(Concept: every branch is declared in three places — find them.)*

### 03 — Parallel 🔱
Add a fourth analyst `competitors`. Then break it on purpose: remove the reducer from `findings` and run — read the error you get. Put it back. *(Concept: reducers are what make fan-in safe.)*

### 04 — Orchestrator–workers 🎼
Cap the plan at 3 sections *in code* (not in the prompt) and add a `review` node between `worker` and END that tightens the assembled report. *(Concept: trust boundaries — never rely on the prompt alone for limits.)*

### 05 — Evaluator–optimizer 🔁
Change the rubric to score 1–10 (structured output) and only pass at ≥ 8. Log the score trajectory into state so the visualizer shows it climbing. *(Concept: judges work better with scales than binary verdicts.)*

### 06 — Supervisor 🕹️
Add a third agent `editor` (plain LLM node) that the supervisor can route to after the writer, and update the supervisor's instructions so the flow becomes research → write → edit → FINISH. Watch whether the supervisor actually uses it. *(Concept: adding a team member = node + route + telling the boss.)*

### Stretch goals
- **Checkpointing:** give a graph a `MemorySaver` and a `thread_id`, run it twice, inspect what persisted.
- **Human-in-the-loop:** make the supervisor `interrupt()` before FINISH for approval.
- **Your own pattern:** in Claude Code, run the `add-pattern` skill and build reflection/self-RAG/debate — then explain its graph to a neighbor using only the visualizer.

## Facilitator notes

- `MODEL=claude-haiku-4-5` keeps a room of 30 fast and cheap; switch to the default `claude-sonnet-5` for the closing demo where output quality shows.
- Pattern 06's `search` tool is a canned corpus (`CORPUS` in the file) — deterministic and offline-friendly; swap in a real search tool only if wifi and budget allow.
- The three predictable crashes (missing reducer, name collision, recursion limit) are *teaching moments* — exercise 03 triggers one deliberately. The `langgraph-debug` skill has the full table.
