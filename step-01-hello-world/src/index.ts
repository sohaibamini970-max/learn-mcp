import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      description:
        "Return a friendly greeting for one person. Use when the user asks to say hello to, or greet, someone by name.",
      inputSchema: {
        name: z.string().min(1).max(100).describe('The person\'s name, for example "Ayesha".'),
      },
    },
    async ({ name }) => ({
      content: [{ type: "text", text: `Hello, ${name}! Nice to meet you.` }],
    }),
  );

  server.registerTool(
    "get_time",
    {
      description:
        'Return the current date and time. Pass an IANA timezone name such as "Europe/London" to get local time. Omit it to get UTC.',
      inputSchema: {
        timezone: z
          .string()
          .optional()
          .describe('Optional IANA timezone name, for example "America/New_York". Omit for UTC.'),
      },
    },
    async ({ timezone }) => {
      const now = new Date();
      try {
        const local = new Intl.DateTimeFormat("en-GB", {
          timeZone: timezone ?? "UTC",
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
        return {
          content: [{ type: "text", text: `${local} (ISO: ${now.toISOString()})` }],
        };
      } catch {
        return {
          isError: true,
          content: [
            { type: "text", text: `Unknown timezone "${timezone}". Use an IANA name such as "Europe/London".` },
          ],
        };
      }
    },
  );

  return server;
}

const mcp = createMcpHandler(createServer);

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      return mcp(request, env, ctx);
    }
    return new Response("Not found", { status: 404 });
  },
};