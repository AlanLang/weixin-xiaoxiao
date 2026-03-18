import { WSClient, generateReqId } from "@wecom/aibot-node-sdk";
import type { WsFrame } from "@wecom/aibot-node-sdk";

function sessionLabel(body: WsFrame["body"]): string {
  return body.chattype === "group" ? `群(${body.chatid})` : "单聊";
}

export function registerMessageHandlers(client: WSClient) {
  client.on("message.text", async (frame: WsFrame) => {
    const { from, text } = frame.body;
    const content = text?.content ?? "";
    console.log(`[文本] ${sessionLabel(frame.body)} ${from.userid}: ${content}`);
    await client.replyStream(frame, generateReqId("stream"), content, true);
  });

  client.on("message.voice", async (frame: WsFrame) => {
    const { from, voice } = frame.body;
    const transcribed = voice?.text ?? "";
    console.log(`[语音] ${sessionLabel(frame.body)} ${from.userid}: ${transcribed}`);
    await client.replyStream(frame, generateReqId("stream"), transcribed, true);
  });

  client.on("message.image", (frame: WsFrame) => {
    const { from } = frame.body;
    console.log(`[图片] ${sessionLabel(frame.body)} ${from.userid}`);
  });

  client.on("message.file", (frame: WsFrame) => {
    const { from, file } = frame.body;
    console.log(`[文件] ${sessionLabel(frame.body)} ${from.userid}: ${file?.filename}`);
  });

  client.on("message.mixed", (frame: WsFrame) => {
    const { from } = frame.body;
    console.log(`[图文] ${sessionLabel(frame.body)} ${from.userid}`);
  });
}
