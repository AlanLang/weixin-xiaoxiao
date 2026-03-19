import http from "http";
import type { WSClient } from "@wecom/aibot-node-sdk";
import { config } from "./config";

const PORT = Number(process.env.PORT ?? 3000);

export function startServer(client: WSClient): void {
  const server = http.createServer(async (req, res) => {
    if (req.method !== "POST" || req.url !== "/send") {
      res.writeHead(404).end(JSON.stringify({ error: "Not Found" }));
      return;
    }

    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      let text: string;
      try {
        const parsed = JSON.parse(body);
        text = parsed.text;
        if (typeof text !== "string" || !text.trim()) {
          res.writeHead(400).end(JSON.stringify({ error: "text 不能为空" }));
          return;
        }
      } catch {
        res.writeHead(400).end(JSON.stringify({ error: "请求体必须是合法的 JSON" }));
        return;
      }

      try {
        await client.sendMessage(config.groupChatId, { msgtype: "markdown", markdown: { content: text } });
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true }));
      } catch (err) {
        console.error("[Server] 发送失败:", err);
        res.writeHead(500).end(JSON.stringify({ error: String(err) }));
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`HTTP 服务已启动，监听端口 ${PORT}`);
  });
}
