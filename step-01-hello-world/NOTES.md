https://learn-mcp-step-01.ahmed369ww.workers.dev/mcp

# Step 01: Hello World

## Run locally

From this step folder, run `npm ci` and then `npm run dev`. Connect MCP Inspector over Streamable HTTP at `http://127.0.0.1:8787/mcp` (use the port printed by Wrangler if it differs). The server does not require sign-in.

## Test

Run `npm run typecheck` and `npm test`. The Workers test sends 20 concurrent calls to `greet` and checks that every caller gets the correct name. In Inspector, list the tools, call `greet` with `Ahmed`, and call `get_time` with `Asia/Karachi`.

## Deploy

Sign into your Cloudflare account with `npx wrangler login`, then run `npm run deploy`. Append `/mcp` to the Worker URL printed by Wrangler. Use that full URL in Claude and ChatGPT, then ask each client to call `greet` with the name Ahmed. The client screenshots are `claude.png` and `chatgpt.png`.
