// Minimal .env loader — stdlib only, no dotenv dependency.
// Shell env vars always win over .env values.
import { readFileSync } from "node:fs";

try {
  const raw = readFileSync(new URL("../.env", import.meta.url), "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  // ponytail: no .env file is fine — key may come from the shell
}
