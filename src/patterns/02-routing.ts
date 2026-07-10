/**
 * PATTERN 02 — Routing
 *
 * A classifier looks at the input and hands it to exactly one specialist.
 * Separation of concerns: each specialist gets its own prompt instead of
 * one mega-prompt trying to handle everything.
 *
 * WHEN TO USE: distinct input categories that deserve different handling
 * (support triage, model selection by difficulty, language routing).
 *
 * KEY LANGGRAPH IDEAS: addConditionalEdges, structured output
 * (withStructuredOutput + zod) so the routing decision is a typed value,
 * never parsed prose.
 */
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { z } from "zod";
import { llm } from "../model";
import type { Pattern } from "./types";

const State = Annotation.Root({
  input: Annotation<string>,
  category: Annotation<"billing" | "technical" | "general">,
  output: Annotation<string>,
});

const routeSchema = z.object({
  category: z
    .enum(["billing", "technical", "general"])
    .describe("Which specialist team should handle this ticket"),
});

async function classify(state: typeof State.State) {
  // Structured output = the LLM must return this exact shape. No regex, no vibes.
  const { category } = await llm(0)
    .withStructuredOutput(routeSchema)
    .invoke(`Classify this customer support ticket:\n\n${state.input}`);
  return { category };
}

// All three specialists share one implementation — only the persona differs.
const specialist = (persona: string) => async (state: typeof State.State) => {
  const res = await llm().invoke(
    `You are ${persona}. Reply to this ticket in under 80 words, concretely:\n\n${state.input}`
  );
  return { output: res.content as string };
};

const graph = new StateGraph(State)
  .addNode("classify", classify)
  .addNode("billing", specialist("a billing specialist who can issue refunds and explain charges"))
  .addNode("technical", specialist("a support engineer who gives precise troubleshooting steps"))
  .addNode("general", specialist("a friendly generalist support agent"))
  .addEdge(START, "classify")
  // The router: a plain function of state → node name. The array tells
  // LangGraph (and the visualizer) every place this edge can go.
  .addConditionalEdges("classify", (s) => s.category, ["billing", "technical", "general"])
  .addEdge("billing", END)
  .addEdge("technical", END)
  .addEdge("general", END)
  .compile();

export default {
  id: "02-routing",
  name: "Routing",
  emoji: "🔀",
  summary:
    "A classifier picks exactly one specialist to handle the input. Each branch gets a focused prompt instead of one prompt trying to do everything.",
  teaches: ["conditional edges", "structured output (zod)", "specialist prompts"],
  defaultInput: "I was charged twice for my subscription this month and I want the duplicate refunded.",
  graph,
} satisfies Pattern;
