import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

const MCP_HEADERS = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
};

// The server may answer with plain JSON or a one-event SSE stream. Handle both.
async function readJsonRpc(res: Response): Promise<any> {
    const body = await res.text();
    if ((res.headers.get("content-type") ?? "").includes("text/event-stream")) {
        const dataLine = body.split("\n").find((line) => line.startsWith("data:"));
        if (!dataLine) throw new Error(`No data line in SSE body: ${body}`);
        return JSON.parse(dataLine.slice("data:".length).trim());
    }
    return JSON.parse(body);
}

describe("greet under concurrency", () => {
    it("answers 20 simultaneous tools/call requests, each with its own name", async () => {
        const names = Array.from({ length: 20 }, (_, i) => `Person${i}`);

        const messages = await Promise.all(
            names.map((name, i) =>
                SELF.fetch("https://example.com/mcp", {
                    method: "POST",
                    headers: MCP_HEADERS,
                    body: JSON.stringify({
                        jsonrpc: "2.0",
                        id: i + 1,
                        method: "tools/call",
                        params: { name: "greet", arguments: { name } },
                    }),
                }).then(readJsonRpc),
            ),
        );

        messages.forEach((msg, i) => {
            expect(msg.id).toBe(i + 1);
            const text: string = msg.result.content[0].text;
            // Contains exactly this request's name and no other "PersonN".
            expect(text.match(/Person\d+/g)).toEqual([names[i]]);
        });
    });
});