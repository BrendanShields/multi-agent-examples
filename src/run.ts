/**
 * Terminal runner.
 *
 *   npm start -- --list          list patterns
 *   npm start 01                 run a pattern with its default input
 *   npm start 03 "your input"    run with your own input
 */
import "./env";
import { inspect } from "node:util";
import { patterns } from "./patterns";
import { toPlain } from "./serialize";

const [idArg, ...rest] = process.argv.slice(2);

if (!idArg || idArg === "--list") {
  console.log("\nPatterns (run with: npm start <id>):\n");
  for (const p of patterns) console.log(`  ${p.emoji}  ${p.id.padEnd(18)} ${p.name}`);
  console.log();
  process.exit(0);
}

const pattern = patterns.find((p) => p.id === idArg || p.id.startsWith(idArg));
if (!pattern) {
  console.error(`Unknown pattern "${idArg}". Try: npm start -- --list`);
  process.exit(1);
}
if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const input = rest.join(" ") || pattern.defaultInput;
console.log(`\n${pattern.emoji}  ${pattern.name}\n   input: ${input}\n`);

const init = pattern.init ?? ((i: string) => ({ input: i }));
const stream = await pattern.graph.stream(init(input), { streamMode: "updates" });

let output = "";
for await (const chunk of stream) {
  for (const [node, update] of Object.entries(chunk as Record<string, unknown>)) {
    console.log(`── ${node}`);
    console.log(inspect(toPlain(update), { depth: 8, colors: true, maxStringLength: 600 }), "\n");
    const u = update as { output?: unknown };
    if (typeof u?.output === "string") output = u.output;
  }
}

console.log(`${"═".repeat(60)}\n\n${output}\n`);
