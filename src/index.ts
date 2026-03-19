import { WSClient } from "@wecom/aibot-node-sdk";
import { config } from "./config";
import { registerMessageHandlers } from "./handlers/message";
import { registerEventHandlers } from "./handlers/event";
import { startServer } from "./server";
import { sendMorningGreeting, scheduleMorningGreeting } from "./morning";

const client = new WSClient({
  botId: config.botId,
  secret: config.secret,
  maxReconnectAttempts: -1, // 无限重连
});

// 连接生命周期
client.on("connected", () => console.log("WebSocket 已连接"));
client.on("authenticated", () => console.log(`${config.botName} 认证成功，开始监听消息...`));
client.on("disconnected", (reason) => console.warn("连接断开:", reason));
client.on("reconnecting", (attempt) => console.log(`重连中... 第 ${attempt} 次`));
client.on("error", (err) => console.error("错误:", err));

// 注册消息和事件处理器
registerMessageHandlers(client);
registerEventHandlers(client);

client.connect();
startServer(client);
scheduleMorningGreeting(() => sendMorningGreeting(client));

// 优雅退出
process.on("SIGINT", () => {
  console.log("\n正在退出...");
  client.disconnect();
  process.exit(0);
});
