import "./env";
import { ChatAnthropic } from "@langchain/anthropic";

export const MODEL = process.env.MODEL ?? "claude-sonnet-5";

/**
 * One place every pattern gets its LLM from.
 *
 * The apiKey fallback lets the visualizer start and draw graphs without a
 * key — actual LLM calls will fail with a clear auth error until
 * ANTHROPIC_API_KEY is set (see .env.example).
 */
export const llm = (temperature = 0.3) =>
  new ChatAnthropic({
    model: MODEL,
    temperature,
    apiKey: process.env.ANTHROPIC_API_KEY ?? "unset-see-env-example",
  });
