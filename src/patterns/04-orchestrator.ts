/**
 * PATTERN 04 — Orchestrator–workers (dynamic map-reduce)
 *
 * Pattern 03 had a FIXED fan-out, wired at build time. Here the
 * orchestrator LLM decides AT RUNTIME how many workers to spawn and what
 * each one does, via the Send API. Then a synthesizer reduces the results.
 *
 * WHEN TO USE: you can't predict the subtasks up front — report sections,
 * files to edit, questions to research. The plan IS model output.
 *
 * KEY LANGGRAPH IDEAS: Send (dynamic parallel dispatch with a custom
 * payload per worker), workers that see only their payload, reducer as
 * the collection point.
 */
import { StateGraph, Annotation, Send, START, END } from "@langchain/langgraph";
import { z } from "zod";
import { llm } from "../model";
import type { Pattern } from "./types";

const State = Annotation.Root({
  input: Annotation<string>,
  plan: Annotation<{ title: string; brief: string }[]>,
  sections: Annotation<string[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),
  output: Annotation<string>,
});

const planSchema = z.object({
  sections: z
    .array(
      z.object({
        title: z.string(),
        brief: z.string().describe("One sentence: what this section must cover"),
      })
    )
    .min(2)
    .max(4)
    .describe("The sections of the report"),
});

async function orchestrate(state: typeof State.State) {
  const { sections } = await llm(0)
    .withStructuredOutput(planSchema)
    .invoke(`Plan a short report on: "${state.input}". Choose 2-4 tight sections.`);
  return { plan: sections };
}

// A worker sees ONLY its Send payload — not the whole graph state.
async function worker(payload: { section: { title: string; brief: string } }) {
  const { title, brief } = payload.section;
  const res = await llm().invoke(
    `Write the report section "${title}" (${brief}). Under 90 words, markdown, no heading — just the body.`
  );
  return { sections: [`## ${title}\n\n${res.content}`] };
}

// The dynamic fan-out: one Send per planned section, each carrying its
// own payload. This is what build-time edges can't express.
const fanOut = (state: typeof State.State) =>
  state.plan.map((section) => new Send("worker", { section }));

async function synthesize(state: typeof State.State) {
  // Workers finish in ANY order — reassemble in plan order.
  const ordered = state.plan
    .map((p) => state.sections.find((s) => s.startsWith(`## ${p.title}`)))
    .filter(Boolean);
  return { output: `# ${state.input}\n\n${ordered.join("\n\n")}` };
}

const graph = new StateGraph(State)
  .addNode("orchestrate", orchestrate)
  .addNode("worker", worker)
  .addNode("synthesize", synthesize)
  .addEdge(START, "orchestrate")
  .addConditionalEdges("orchestrate", fanOut, ["worker"])
  .addEdge("worker", "synthesize")
  .addEdge("synthesize", END)
  .compile();

export default {
  id: "04-orchestrator",
  name: "Orchestrator–workers",
  emoji: "🎼",
  summary:
    "An orchestrator LLM plans subtasks at runtime and Send() spawns one worker per subtask in parallel; a reducer collects and a synthesizer assembles. Dynamic map-reduce.",
  teaches: ["Send API", "runtime fan-out", "worker payloads", "map-reduce"],
  defaultInput: "The impact of AI coding assistants on junior developers",
  graph,
} satisfies Pattern;
