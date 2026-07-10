/**
 * PATTERN 03 — Parallelization (fan-out / fan-in)
 *
 * Three analysts look at the same question from different angles AT THE
 * SAME TIME, then a synthesizer merges their findings. Faster than a
 * chain, and each angle gets undivided attention.
 *
 * WHEN TO USE: independent subtasks over the same input — multiple
 * review lenses, guardrail checks alongside generation, N drafts to
 * pick from.
 *
 * KEY LANGGRAPH IDEAS: multiple edges from one node = parallel branches;
 * a REDUCER on a state key so concurrent writes append instead of
 * colliding; addEdge([a, b, c], next) as the join barrier.
 */
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { llm } from "../model";
import type { Pattern } from "./types";

const State = Annotation.Root({
  input: Annotation<string>,
  // Without this reducer, parallel writes to the same key throw
  // INVALID_CONCURRENT_GRAPH_UPDATE. With it, updates append.
  findings: Annotation<string[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),
  output: Annotation<string>,
});

// One implementation, three lenses.
const analyst = (lens: string) => async (state: typeof State.State) => {
  const res = await llm().invoke(
    `In under 60 words, analyze ONLY the ${lens} of this decision:\n\n${state.input}`
  );
  return { findings: [`${lens.toUpperCase()}\n${res.content}`] };
};

async function synthesize(state: typeof State.State) {
  const res = await llm(0.2).invoke(
    `Three analysts reviewed a decision. Merge their findings into a crisp recommendation (<120 words) with a clear verdict.\n\nDecision: ${state.input}\n\n${state.findings.join("\n\n")}`
  );
  return { output: res.content as string };
}

const graph = new StateGraph(State)
  .addNode("benefits", analyst("benefits and upside"))
  .addNode("risks", analyst("risks and failure modes"))
  .addNode("costs", analyst("costs and effort"))
  .addNode("synthesize", synthesize)
  // Three edges out of START = all three run in the same superstep.
  .addEdge(START, "benefits")
  .addEdge(START, "risks")
  .addEdge(START, "costs")
  // Array source = wait for ALL of them before synthesizing (the join).
  .addEdge(["benefits", "risks", "costs"], "synthesize")
  .addEdge("synthesize", END)
  .compile();

export default {
  id: "03-parallel",
  name: "Parallel fan-out / fan-in",
  emoji: "🔱",
  summary:
    "Independent analysts run concurrently on the same input, a reducer collects their findings, and a final node synthesizes. Speed + focus per angle.",
  teaches: ["parallel branches", "reducers (concurrent writes)", "join barrier"],
  defaultInput: "Should our 20-person startup adopt a 4-day work week?",
  graph,
} satisfies Pattern;
