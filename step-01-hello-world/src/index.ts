import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function createServer() {
  const server = new McpServer({ name: "stockroom-hello", version: "1.0.0" });

  server.registerTool(
    "greet",
    {
      description: "Greet a person by name.",
      inputSchema: z.object({ name: z.string().min(1).max(200).describe("The person's name") }),
      annotations: { readOnlyHint: true },
    },
    async ({ name }) => ({ content: [{ type: "text", text: `Hello, ${name}!` }] }),
  );

  server.registerTool(
    "get_time",
    {
      description: "Get the current time in an IANA time zone; defaults to UTC.",
      inputSchema: z.object({ timezone: z.string().max(100).optional().describe("IANA time zone, such as Asia/Karachi") }),
      annotations: { readOnlyHint: true },
    },
    async ({ timezone }) => {
      const zone = timezone ?? "UTC";
      try {
        const time = new Intl.DateTimeFormat("en-GB", {
          timeZone: zone, dateStyle: "full", timeStyle: "long",
        }).format(new Date());
        return { content: [{ type: "text", text: `${time} (${zone})` }] };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return { isError: true, content: [{ type: "text", text: `Invalid time zone: ${zone}. Use an IANA time zone such as Asia/Karachi.` }] };
      }
    },
  );
  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request, env, ctx) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler;
