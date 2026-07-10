/**
 * Every pattern in this workshop exports one of these.
 * Convention: graph state has an `input` (string in) and an `output`
 * (string deliverable) — the runner and visualizer rely on `output`.
 */
export type Pattern = {
  /** e.g. "01-sequential" — also the CLI argument (`npm start 01`) */
  id: string;
  name: string;
  emoji: string;
  /** One short paragraph: what the pattern is and when to reach for it. */
  summary: string;
  /** Concept chips shown in the visualizer. */
  teaches: string[];
  defaultInput: string;
  /** Compiled LangGraph. Typed loosely on purpose — the generics buy nothing here. */
  graph: any;
  /** Build the initial state from the user's input. Default: ({ input }). */
  init?: (input: string) => Record<string, unknown>;
};
