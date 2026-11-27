import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

const id = z.uuid().describe("Note ID returned by create_note or list_notes");
const noteSchema = z.object({ id: z.uuid(), text: z.string(), createdAt: z.string() });
const key = (value: string) => `note:${value}`;
const error = (message: string) => ({ isError: true, content: [{ type: "text" as const, text: message }] });

function createServer() {
  const server = new McpServer({ name: "stockroom-notes", version: "1.0.0" });
  server.registerTool("list_notes", {
    description: "List a page of note IDs and creation times. Use get_note to read a note's text.",
    inputSchema: z.object({ limit: z.number().int().min(1).max(20).default(10).describe("Maximum notes per page, default 10"), cursor: z.string().max(2048).optional().describe("Next-page cursor from a previous list_notes result") }),
    annotations: { title: "List notes", readOnlyHint: true, destructiveHint: false },
  }, async ({ limit, cursor }) => {
    try {
      const page = await env.NOTES.list<{ createdAt: string }>({ prefix: "note:", limit, cursor });
      const notes = page.keys.map((entry) => ({ id: entry.name.slice(5), createdAt: entry.metadata?.createdAt ?? "unknown" }));
      const result = { notes, nextCursor: page.list_complete ? null : page.cursor };
      return { content: [{ type: "text", text: `Found ${notes.length} notes on this page.\n${JSON.stringify(result)}` }], structuredContent: result };
    } catch { return error("Could not list notes. Check the cursor or try again later."); }
  });
  server.registerTool("get_note", {
    description: "Read one note by its ID. Use list_notes to find IDs.",
    inputSchema: z.object({ id }),
    annotations: { title: "Get note", readOnlyHint: true, destructiveHint: false },
  }, async ({ id }) => {
    try {
      const raw = await env.NOTES.get(key(id), "json");
      if (raw === null) return error("Note not found. Check the ID with list_notes and try again; recent changes may take time to appear.");
      const parsed = noteSchema.safeParse(raw);
      if (!parsed.success) return error("The stored note could not be read. Try again later.");
      return { content: [{ type: "text", text: `Note ${id}: ${parsed.data.text}` }], structuredContent: { note: parsed.data } };
    } catch { return error("Could not read the note. Try again later."); }
  });
  server.registerTool("create_note", {
    description: "Create a sales account note from the supplied text. Returns its ID for later retrieval.",
    inputSchema: z.object({ text: z.string().trim().min(1).max(2000).describe("Sales account note text, up to 2000 characters") }),
    annotations: { title: "Create note", readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, async ({ text }) => {
    try {
      const note = { id: crypto.randomUUID(), text, createdAt: new Date().toISOString() };
      await env.NOTES.put(key(note.id), JSON.stringify(note), { metadata: { createdAt: note.createdAt } });
      return { content: [{ type: "text", text: `Created note ${note.id}.` }], structuredContent: { note } };
    } catch { return error("Could not create the note. Check the list before retrying to avoid a duplicate."); }
  });
  server.registerTool("delete_note", {
    description: "Permanently delete a note by ID. Use list_notes to find IDs and get_note to inspect one first.",
    inputSchema: z.object({ id }),
    annotations: { title: "Delete note", readOnlyHint: false, destructiveHint: true, idempotentHint: true },
  }, async ({ id }) => {
    try {
      if (await env.NOTES.get(key(id)) === null) return error("Note not found. Check the ID with list_notes and try again; recent changes may take time to appear.");
      await env.NOTES.delete(key(id));
      return { content: [{ type: "text", text: `Deleted note ${id}.` }], structuredContent: { id, deleted: true } };
    } catch { return error("Could not delete the note. Check the note before retrying."); }
  });
  return server;
}

const handler = createMcpHandler(createServer);
export default { fetch(request, bindings, ctx) { return handler(request, bindings, ctx); } } satisfies ExportedHandler;
