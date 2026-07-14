import "./env";
import { ChatOpenAI } from "@langchain/openai";

export const MODEL = process.env.MODEL ?? "gpt-4o-mini";

/**
 * One place every pattern gets its LLM from.
 *
 * Uses any OpenAI-compatible endpoint. Set OPENAI_BASE_URL to point at a
 * local server (Ollama, llama.cpp, vLLM) or another provider (Groq,
 * Together, OpenRouter); leave it unset for OpenAI itself.
 *
 * The apiKey fallback lets the visualizer start and draw graphs without a
 * key — actual LLM calls will fail with a clear auth error until
 * OPENAI_API_KEY is set (see .env.example).
 */
export const llm = (temperature = 0.3) =>
  new ChatOpenAI({
    model: MODEL,
    temperature,
    apiKey: process.env.OPENAI_API_KEY ?? "unset-see-env-example",
    configuration: { baseURL: process.env.OPENAI_BASE_URL },
  });
