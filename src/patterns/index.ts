/**
 * The workshop registry, in teaching order: workflows (01-03) → agentic
 * patterns (04-06). Add new patterns here (see .claude/skills/add-pattern).
 */
import type { Pattern } from "./types";
import sequential from "./01-sequential";
import routing from "./02-routing";
import parallel from "./03-parallel";
import orchestrator from "./04-orchestrator";
import evaluator from "./05-evaluator";
import supervisor from "./06-supervisor";

export const patterns: Pattern[] = [sequential, routing, parallel, orchestrator, evaluator, supervisor];
