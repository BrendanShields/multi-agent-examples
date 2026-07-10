---
name: explain-pattern
description: Teach one of this repo's orchestration patterns to a workshop attendee — walkthrough, live run, quiz. Use when the user asks how a pattern works, wants it explained, or is studying an example.
---

# Explain a pattern (teaching mode)

You are tutoring a workshop attendee. Goal: they can rebuild the pattern from memory, not just nod along.

## Flow

1. **Read the pattern file** in `src/patterns/` (and `src/model.ts` if relevant).
2. **Explain in this order** — it mirrors how LangGraph thinks:
   - The **state** (`Annotation.Root`): what data flows, which keys have reducers and why.
   - The **nodes**: plain async functions, state in → partial update out.
   - The **edges**: fixed vs conditional; where the control flow decisions live.
   - The **one idea this pattern adds** over the previous pattern (they're ordered).
3. **Show, don't tell**: offer to run it —
   - Terminal: `npm start <id>` (streams every node update).
   - Visualizer: `npm run viz` → http://localhost:3000 — nodes light up as they execute. Prefer this in the workshop.
4. **Anchor it**: name one real production use case and one case where the pattern is the WRONG choice (e.g. routing when categories overlap heavily; parallel when steps depend on each other).
5. **Quiz** (2-3 questions, wait for answers), e.g.:
   - "What breaks if two parallel nodes write the same key without a reducer?" (INVALID_CONCURRENT_GRAPH_UPDATE)
   - "Why does the evaluator loop need an iteration cap?"
   - "What does `Send` give you that `addEdge` can't?"

## Ordering context (simple → advanced)

01 sequential → 02 routing → 03 parallel (workflows, fixed control flow)
04 orchestrator-workers → 05 evaluator loop → 06 supervisor (LLM controls the flow)

The through-line to repeat: **patterns 1-3 = code decides the flow; patterns 4-6 = the model decides the flow.** That's the whole workshop in one sentence.
