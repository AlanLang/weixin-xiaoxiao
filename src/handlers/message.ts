import type { WSClient, WsFrame } from "@wecom/aibot-node-sdk";
import { route } from "../router";

function sessionLabel(body: WsFrame["body"]): string {
  return body.chattype === "group" ? `群(${body.chatid})` : "单聊";
}

export function registerMessageHandlers(client: WSClient) {
  client.on("message.text", async (frame: WsFrame) => {
    const { from, text } = frame.body;
    console.log(`[文本] ${sessionLabel(frame.body)} ${from.userid}: ${text?.content}`);
    await route(frame, client);
  });

  client.on("message.voice", (frame: WsFrame) => {
    const { from, voice } = frame.body;
    console.log(`[语音] ${sessionLabel(frame.body)} ${from.userid}: ${voice?.text ?? ""}`);
  });

  client.on("message.image", (frame: WsFrame) => {
    console.log(`[图片] ${sessionLabel(frame.body)} ${frame.body.from.userid}`);
  });

  client.on("message.file", (frame: WsFrame) => {
    console.log(`[文件] ${sessionLabel(frame.body)} ${frame.body.from.userid}: ${frame.body.file?.filename}`);
  });

  client.on("message.mixed", (frame: WsFrame) => {
    console.log(`[图文] ${sessionLabel(frame.body)} ${frame.body.from.userid}`);
  });
}
