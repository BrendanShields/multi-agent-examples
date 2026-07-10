/**
 * PATTERN 01 — Sequential chain (prompt chaining)
 *
 * The simplest orchestration: break a task into fixed steps and run them
 * in order, each step building on the last. outline → draft → polish.
 *
 * WHEN TO USE: the task decomposes cleanly into a known, fixed sequence
 * and each step improves on the previous one's output.
 *
 * KEY LANGGRAPH IDEAS: Annotation state, nodes as plain async functions
 * that return *partial* state updates, straight edges.
 */
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { llm } from "../model";
import type { Pattern } from "./types";

// The state that flows through the graph. Each node reads what it needs
// and returns only the keys it changes — LangGraph merges them in.
// (Note: a node name may not reuse a state key, hence verb node names.)
const State = Annotation.Root({
  input: Annotation<string>,
  outline: Annotation<string>,
  draft: Annotation<string>,
  output: Annotation<string>,
});

async function plan(state: typeof State.State) {
  const res = await llm().invoke(
    `Write a 3-bullet outline for: ${state.input}\nBullets only, no preamble.`
  );
  return { outline: res.content as string };
}

async function write(state: typeof State.State) {
  const res = await llm().invoke(
    `Write a short piece (<120 words) following this outline:\n${state.outline}\n\nTask: ${state.input}`
  );
  return { draft: res.content as string };
}

async function polish(state: typeof State.State) {
  const res = await llm(0.2).invoke(
    `Edit this for punch and clarity. Keep it under 100 words. Return only the edited text.\n\n${state.draft}`
  );
  return { output: res.content as string };
}

const graph = new StateGraph(State)
  .addNode("plan", plan)
  .addNode("write", write)
  .addNode("polish", polish)
  .addEdge(START, "plan")
  .addEdge("plan", "write")
  .addEdge("write", "polish")
  .addEdge("polish", END)
  .compile();

export default {
  id: "01-sequential",
  name: "Sequential chain",
  emoji: "⛓️",
  summary:
    "Fixed pipeline: each step feeds the next (outline → draft → polish). The 'hello world' of orchestration — use it when the steps are known up front and order matters.",
  teaches: ["Annotation state", "nodes as functions", "partial state updates", "edges"],
  defaultInput: "A product announcement for a coffee mug that refuses to brew before 7am",
  graph,
} satisfies Pattern;
