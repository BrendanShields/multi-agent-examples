/**
 * PATTERN 05 — Evaluator–optimizer (generate → critique → loop)
 *
 * One LLM generates, another judges it against a rubric. Fail → loop back
 * WITH the feedback and try again. Pass (or hit the retry cap) → done.
 * This is the first graph with a CYCLE.
 *
 * WHEN TO USE: quality is checkable and worth iterating for — copy that
 * must meet a bar, code that must pass review, translations, summaries.
 *
 * KEY LANGGRAPH IDEAS: cycles via conditional edges, a loop guard
 * (iteration cap) so the graph always terminates, feedback carried in
 * state.
 */
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { z } from "zod";
import { llm } from "../model";
import type { Pattern } from "./types";

const MAX_ITERATIONS = 3;

const State = Annotation.Root({
  input: Annotation<string>,
  attempt: Annotation<string>,
  feedback: Annotation<string>,
  verdict: Annotation<"pass" | "revise">,
  // Sum-reducer: generate returns { iterations: 1 } each time = a counter.
  iterations: Annotation<number>({ reducer: (a, b) => a + b, default: () => 0 }),
  output: Annotation<string>,
});

async function generate(state: typeof State.State) {
  const retry = state.feedback
    ? `\n\nYour previous attempt:\n${state.attempt}\n\nThe editor rejected it: ${state.feedback}\nWrite an improved version.`
    : "";
  const res = await llm(0.9).invoke(`${state.input}${retry}\n\nReturn only the result, nothing else.`);
  return { attempt: res.content as string, iterations: 1 };
}

const reviewSchema = z.object({
  verdict: z.enum(["pass", "revise"]),
  feedback: z.string().describe("If revising: the single most important fix. If passing: why it works."),
});

async function evaluate(state: typeof State.State) {
  const res = await llm(0)
    .withStructuredOutput(reviewSchema)
    .invoke(
      `You are a ruthless editor. Task: "${state.input}"\n\nSubmission:\n${state.attempt}\n\nPass ONLY if it is genuinely sharp, correct, and would impress a picky reader.`
    );
  return { verdict: res.verdict, feedback: res.feedback };
}

// No LLM here — nodes can be plain functions.
function accept(state: typeof State.State) {
  const note =
    state.verdict === "pass" ? "" : `\n\n_(accepted after ${MAX_ITERATIONS} attempts — retry cap hit)_`;
  return { output: state.attempt + note };
}

// The loop guard: without the iteration cap this could cycle forever
// (well, until LangGraph's recursionLimit kills it).
const decide = (state: typeof State.State) =>
  state.verdict === "pass" || state.iterations >= MAX_ITERATIONS ? "accept" : "generate";

const graph = new StateGraph(State)
  .addNode("generate", generate)
  .addNode("evaluate", evaluate)
  .addNode("accept", accept)
  .addEdge(START, "generate")
  .addEdge("generate", "evaluate")
  .addConditionalEdges("evaluate", decide, ["accept", "generate"])
  .addEdge("accept", END)
  .compile();

export default {
  id: "05-evaluator",
  name: "Evaluator–optimizer",
  emoji: "🔁",
  summary:
    "Generator and evaluator in a loop: critique feeds back into the next attempt until it passes the rubric or hits the retry cap. Your first cycle.",
  teaches: ["cycles", "loop guards", "LLM-as-judge", "feedback in state"],
  defaultInput: "Write a one-liner joke about TypeScript generics",
  graph,
} satisfies Pattern;
