import type { WSClient, WsFrame } from "@wecom/aibot-node-sdk";
import { config } from "../config";

export function registerEventHandlers(client: WSClient) {
  client.on("event.enter_chat", async (frame: WsFrame) => {
    const { from } = frame.body;
    console.log(`[事件] 用户 ${from.userid} 进入单聊`);
    await client.replyWelcome(frame, {
      msgtype: "text",
      text: { content: `你好！我是${config.botName}，有什么可以帮你的吗？` },
    });
  });

  client.on("event.template_card_event", (frame: WsFrame) => {
    const { from, event } = frame.body;
    console.log(`[事件] 卡片点击 ${from.userid} key=${event?.event_key} task=${event?.task_id}`);
  });

  client.on("event.feedback_event", (frame: WsFrame) => {
    const { from, event } = frame.body;
    console.log(`[事件] 用户反馈 ${from.userid}:`, event);
  });
}
