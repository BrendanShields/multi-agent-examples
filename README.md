# Multi-Agent Orchestration Workshop

Six orchestration patterns, simple → advanced, built with [LangChain.js](https://js.langchain.com) + [LangGraph.js](https://langchain-ai.github.io/langgraphjs/) and Claude — each one a small, heavily-commented graph you can run in the terminal or watch execute live in the built-in visualizer.

**The through-line:** patterns 01–03 are *workflows* (your code decides the control flow); patterns 04–06 are *agentic* (the model decides the control flow). Everything else is detail.

## Setup

```sh
npm install
cp .env.example .env   # add your OPENAI_API_KEY
```

Requires Node ≥ 20. Default model is `gpt-4o-mini`; set `MODEL` in `.env` to switch, or `OPENAI_BASE_URL` to point at any OpenAI-compatible endpoint (Ollama, vLLM, Groq, Together, OpenRouter).

## Run

```sh
npm run viz            # visualizer → http://localhost:3000  (the workshop main stage)
npm start -- --list    # list patterns
npm start 03           # run one in the terminal with its default input
npm start 03 "Should we rewrite the backend in Rust?"
```

The visualizer draws each pattern's graph (generated straight from the compiled LangGraph — it can't drift from the code) and lights nodes up as they execute, with a per-node log of every state update and the final output.

Without an API key the visualizer still renders all graphs — only **Run** needs the key.

## The patterns

| # | Pattern | One idea it adds | Control flow |
|---|---------|------------------|--------------|
| 01 | ⛓️ Sequential chain | State flows through fixed steps | code |
| 02 | 🔀 Routing | A classifier picks one branch (structured output) | code |
| 03 | 🔱 Parallel fan-out/fan-in | Concurrent branches + reducers + join | code |
| 04 | 🎼 Orchestrator–workers | The plan is model output; `Send` spawns workers at runtime | model |
| 05 | 🔁 Evaluator–optimizer | Cycles: critique feeds the next attempt, with a loop guard | model |
| 06 | 🕹️ Multi-agent supervisor | Tool-using agents as nodes; a supervisor routes turn by turn | model |

Read them in order — each file's header comment says WHAT / WHEN TO USE / KEY LANGGRAPH IDEAS, and each introduces exactly one new concept.

They map onto Anthropic's [Building effective agents](https://www.anthropic.com/research/building-effective-agents) taxonomy: prompt chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer, and agents.

## Repo layout

```
src/
  model.ts            the one place LLMs are constructed (model + key)
  patterns/           one file per pattern + types.ts + the registry (index.ts)
  run.ts              terminal runner (streams every node update)
  server.ts           visualizer server — node stdlib only, no framework
  serialize.ts        makes LangChain messages JSON-loggable
public/index.html     visualizer UI (vanilla JS + mermaid)
WORKSHOP.md           agenda + hands-on exercises
.claude/skills/       Claude Code skills (see below)
```

## Using Claude Code with this repo

The repo ships three skills for [Claude Code](https://claude.com/claude-code):

- **add-pattern** — scaffolds a new pattern with the repo's conventions and registers it
- **explain-pattern** — tutoring mode: walkthrough, live run, quiz questions
- **langgraph-debug** — symptom→fix table for the errors attendees actually hit

Open the repo in Claude Code and ask e.g. *"explain pattern 04"* or *"add a pattern that does self-RAG"* — the skills trigger automatically.

## Troubleshooting

Most failures are one of six known ones (missing reducer, recursion limit, node/state name collision, missing key, wrong node return shape, Send payload mismatch) — see [.claude/skills/langgraph-debug/SKILL.md](.claude/skills/langgraph-debug/SKILL.md) for the table, or just ask Claude Code.
