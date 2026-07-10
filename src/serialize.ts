/**
 * LangGraph state updates can contain BaseMessage instances, which don't
 * JSON-stringify readably. Flatten everything to plain, loggable data.
 */
export function toPlain(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(toPlain);
  if (v && typeof v === "object") {
    const m = v as Record<string, any>;
    if (typeof m.getType === "function" || typeof m._getType === "function") {
      // It's a BaseMessage
      return {
        role: m.getType?.() ?? m._getType?.(),
        ...(m.name ? { name: m.name } : {}),
        content: m.content,
        ...(m.tool_calls?.length
          ? { tool_calls: m.tool_calls.map((t: any) => ({ name: t.name, args: t.args })) }
          : {}),
      };
    }
    return Object.fromEntries(Object.entries(m).map(([k, val]) => [k, toPlain(val)]));
  }
  return v;
}
