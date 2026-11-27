import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

async function call(name: string, args: object) {
  const response = await SELF.fetch("http://localhost/mcp", {
    method: "POST",
    headers: { Host: "localhost", "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  });
  expect(response.status).toBe(200);
  const body = await response.text();
  const json = body.startsWith("event:") ? body.split("\n").find((line) => line.startsWith("data: "))!.slice(6) : body;
  return JSON.parse(json).result;
}

describe("notes tools", () => {
  it("creates, lists, reads and deletes a note across requests", async () => {
    const created = await call("create_note", { text: "Called Karachi Foods" });
    const id = created.structuredContent.note.id;
    expect(created.structuredContent.note.text).toBe("Called Karachi Foods");
    const listed = await call("list_notes", {});
    expect(listed.structuredContent.notes.some((note: { id: string }) => note.id === id)).toBe(true);
    expect(listed.content[0].text).toContain(id);
    expect((await call("get_note", { id })).structuredContent.note.text).toBe("Called Karachi Foods");
    expect((await call("delete_note", { id })).structuredContent.deleted).toBe(true);
    expect((await call("get_note", { id })).isError).toBe(true);
  });
  it("rejects invalid input and reports missing notes", async () => {
    expect((await call("create_note", { text: " " })).isError).toBe(true);
    expect((await call("get_note", { id: "not-an-id" })).isError).toBe(true);
    expect((await call("get_note", { id: "00000000-0000-4000-8000-000000000000" })).isError).toBe(true);
  });
});
