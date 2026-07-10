/**
 * PATTERN 06 — Multi-agent supervisor
 *
 * Real agents, not just LLM calls. A supervisor routes work between a
 * researcher (a ReAct agent with a tool) and a writer, over a SHARED
 * MESSAGE HISTORY, until it decides the job is done.
 *
 * WHEN TO USE: open-ended tasks needing different capabilities in an
 * order you can't hardcode — research-then-write, code-then-test,
 * plan-then-execute with backtracking.
 *
 * KEY LANGGRAPH IDEAS: MessagesAnnotation (shared conversation as state),
 * createReactAgent as a NODE inside a bigger graph, supervisor as a
 * structured-output router, agent loop guards.
 */
import { StateGraph, Annotation, MessagesAnnotation, START, END } from "@langchain/langgraph";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tool } from "@langchain/core/tools";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { llm } from "../model";
import type { Pattern } from "./types";

const MAX_AGENT_TURNS = 6;

const State = Annotation.Root({
  ...MessagesAnnotation.spec, // messages: BaseMessage[] with an append reducer
  next: Annotation<string>,
  output: Annotation<string>,
});

// ponytail: canned search corpus — deterministic, free, works offline.
// Swap for a real search tool (Tavily, Brave) when you need live data.
const CORPUS: [string, string][] = [
  [
    "remote work",
    "Stanford 2024: remote workers 13% more productive on routine tasks; hybrid teams report weaker mentorship for juniors. Buffer survey: 98% want remote to continue; top struggle is collaboration across time zones.",
  ],
  [
    "four-day",
    "UK 2023 pilot (61 firms): revenue flat to +1.4%, resignations down 57%; 56 firms kept the schedule. Critics note most participants were knowledge-work SMEs.",
  ],
  [
    "ai coding",
    "GitHub 2024: developers using AI assistants complete tasks up to 55% faster; concerns center on skill atrophy in juniors and unreviewed generated code entering production.",
  ],
];

const search = tool(
  async ({ query }: { query: string }) => {
    const q = query.toLowerCase();
    const hit = CORPUS.find(([k]) => q.includes(k));
    return hit?.[1] ?? "No results. Reason from general knowledge and say you did so.";
  },
  {
    name: "search",
    description: "Search the web for facts and statistics.",
    schema: z.object({ query: z.string().describe("What to search for") }),
  }
);

// A full ReAct agent (its own internal LLM⇄tool loop), used as ONE node.
const researcher = createReactAgent({
  llm: llm(0),
  tools: [search],
  prompt:
    "You are a researcher. Use the search tool, then reply with 3-5 bullet-point findings. Bullets only, no prose.",
});

async function researcherNode(state: typeof State.State) {
  const result = await researcher.invoke({ messages: state.messages });
  const last = result.messages.at(-1)!;
  // Name the message so the supervisor (and the log) knows who spoke.
  return { messages: [new AIMessage({ content: last.content as string, name: "researcher" })] };
}

// The writer is a plain LLM node — you can mix agents and simple nodes freely.
async function writerNode(state: typeof State.State) {
  const res = await llm(0.7).invoke([
    new SystemMessage(
      "You are a writer. Produce the deliverable the user asked for, using any research in the conversation. Reply with the deliverable only."
    ),
    ...state.messages,
  ]);
  return { messages: [new AIMessage({ content: res.content as string, name: "writer" })] };
}

const decisionSchema = z.object({
  next: z.enum(["researcher", "writer", "FINISH"]),
  reason: z.string().describe("One sentence: why"),
});

async function supervisor(state: typeof State.State) {
  // Loop guard: a confused supervisor must not ping-pong forever.
  const turns = state.messages.filter((m) => m.name).length;
  if (turns >= MAX_AGENT_TURNS) return { next: "FINISH" };

  const { next } = await llm(0)
    .withStructuredOutput(decisionSchema)
    .invoke([
      new SystemMessage(
        `You manage a team working on the user's request.
Team: researcher (finds facts with a search tool), writer (produces the final deliverable).
Pick who acts next, or FINISH when the deliverable exists in the conversation.
Typical flow: researcher → writer → FINISH. Never pick the same member twice in a row unless their output was unusable.`
      ),
      ...state.messages,
    ]);
  return { next };
}

function finish(state: typeof State.State) {
  const deliverable = [...state.messages].reverse().find((m) => m.name === "writer");
  return { output: (deliverable?.content as string) ?? "(the writer never produced a deliverable)" };
}

const graph = new StateGraph(State)
  .addNode("supervisor", supervisor)
  .addNode("researcher", researcherNode)
  .addNode("writer", writerNode)
  .addNode("finish", finish)
  .addEdge(START, "supervisor")
  .addConditionalEdges("supervisor", (s) => s.next, {
    researcher: "researcher",
    writer: "writer",
    FINISH: "finish",
  })
  // Agents always report back to the supervisor.
  .addEdge("researcher", "supervisor")
  .addEdge("writer", "supervisor")
  .addEdge("finish", END)
  .compile();

export default {
  id: "06-supervisor",
  name: "Multi-agent supervisor",
  emoji: "🕹️",
  summary:
    "A supervisor routes between a tool-using researcher agent and a writer over shared message history, deciding each turn who acts next — or FINISH. The full multi-agent shape.",
  teaches: ["MessagesAnnotation", "createReactAgent", "agents as nodes", "supervisor routing", "turn guards"],
  defaultInput: "Research the evidence on 4-day work weeks and write a punchy LinkedIn post about it",
  graph,
  init: (input: string) => ({ messages: [new HumanMessage(input)] }),
} satisfies Pattern;
