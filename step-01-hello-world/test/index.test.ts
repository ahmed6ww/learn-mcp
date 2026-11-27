import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("request isolation", () => {
  it("keeps 20 concurrent greetings separate", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Person-${i}`);
    const results = await Promise.all(names.map(async (name, id) => {
      const response = await SELF.fetch("http://localhost/mcp", {
        method: "POST",
        headers: { Host: "localhost", "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25" },
        body: JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name: "greet", arguments: { name } } }),
      });
      expect(response.status, await response.clone().text()).toBe(200);
      const body = await response.text();
      const json = body.startsWith("event:") ? body.split("\n").find((line) => line.startsWith("data: "))!.slice(6) : body;
      return JSON.parse(json).result.content[0].text;
    }));
    expect(results).toEqual(names.map((name) => `Hello, ${name}!`));
  });
});
