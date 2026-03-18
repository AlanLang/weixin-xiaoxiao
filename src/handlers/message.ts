import { WSClient, generateReqId } from "@wecom/aibot-node-sdk";
import type { WsFrame } from "@wecom/aibot-node-sdk";
import { getUserOpenPRs, formatPRList } from "../bitbucket";

function sessionLabel(body: WsFrame["body"]): string {
  return body.chattype === "group" ? `群(${body.chatid})` : "单聊";
}

export function registerMessageHandlers(client: WSClient) {
  client.on("message.text", async (frame: WsFrame) => {
    const { from, text } = frame.body;
    const content = text?.content?.trim() ?? "";
    console.log(`[文本] ${sessionLabel(frame.body)} ${from.userid}: ${content}`);

    const streamId = generateReqId("stream");
    try {
      const prs = await getUserOpenPRs(from.userid);
      const reply = formatPRList(prs, from.userid);
      await client.replyStream(frame, streamId, reply, true);
    } catch (err) {
      console.error(`[Bitbucket] 查询 ${from.userid} PR 失败:`, err);
      await client.replyStream(frame, streamId, "查询 PR 列表失败，请稍后再试。", true);
    }
  });

  client.on("message.voice", async (frame: WsFrame) => {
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
