/**
 * The visualizer: a zero-dependency HTTP server (node stdlib only).
 *
 *   GET /              the UI (public/index.html)
 *   GET /api/patterns  pattern metadata + mermaid diagram for each graph
 *   GET /api/run       Server-Sent Events: one `node` event per node
 *                      execution, then `done` (or `error`)
 *
 * Run: npm run viz → http://localhost:3000
 */
import "./env";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { patterns } from "./patterns";
import { toPlain } from "./serialize";

const html = readFileSync(new URL("../public/index.html", import.meta.url));

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  if (url.pathname === "/api/patterns") {
    const list = patterns.map((p) => ({
      id: p.id,
      name: p.name,
      emoji: p.emoji,
      summary: p.summary,
      teaches: p.teaches,
      defaultInput: p.defaultInput,
      mermaid: p.graph.getGraph().drawMermaid(),
    }));
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(list));
    return;
  }

  if (url.pathname === "/api/run") {
    const pattern = patterns.find((p) => p.id === url.searchParams.get("id"));
    if (!pattern) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    const send = (event: string, data: unknown) =>
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

    if (!process.env.ANTHROPIC_API_KEY) {
      send("error", {
        message: "ANTHROPIC_API_KEY is not set. Copy .env.example to .env, add your key, restart the server.",
      });
      res.end();
      return;
    }

    // Stop burning tokens if the browser tab bails mid-run.
    const abort = new AbortController();
    req.on("close", () => abort.abort());

    const input = url.searchParams.get("input") || pattern.defaultInput;
    const init = pattern.init ?? ((i: string) => ({ input: i }));
    try {
      let output = "";
      const stream = await pattern.graph.stream(init(input), {
        streamMode: "updates",
        signal: abort.signal,
      });
      for await (const chunk of stream) {
        for (const [node, update] of Object.entries(chunk as Record<string, unknown>)) {
          send("node", { node, update: toPlain(update) });
          const u = update as { output?: unknown };
          if (typeof u?.output === "string") output = u.output;
        }
      }
      send("done", { output });
    } catch (e) {
      if (!abort.signal.aborted) send("error", { message: (e as Error).message });
    }
    res.end();
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, () => {
  console.log(`\n🧩 Orchestration visualizer → http://localhost:${port}\n`);
  if (!process.env.ANTHROPIC_API_KEY)
    console.log("⚠  ANTHROPIC_API_KEY not set — graphs will render, but runs will fail until you create .env\n");
});
