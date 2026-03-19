import type { WSClient, WsFrame } from "@wecom/aibot-node-sdk";
import { generateReqId } from "@wecom/aibot-node-sdk";
import { getUserOpenPRs, formatPRList, getReviewersToMention } from "./bitbucket";
import { sendMention } from "./webhook";
import { streamChat } from "./ai";

interface Command {
  /** 返回 true 则命中此命令 */
  match: (text: string) => boolean;
  handle: (frame: WsFrame, client: WSClient) => Promise<void>;
}

const commands: Command[] = [
  {
    // 查询自己的 PR 列表
    match: (text) => text === "" || /^(我的\s*pr|查pr|pr列表)$/i.test(text),
    handle: async (frame, client) => {
      const username = frame.body.from.userid;
      const streamId = generateReqId("stream");
      try {
        const prs = await getUserOpenPRs(username);
        await client.replyStream(frame, streamId, formatPRList(prs, username), true);
        const reviewers = getReviewersToMention(prs);
        if (reviewers.length > 0) {
          await sendMention(reviewers, "请及时审核以上 PR，谢谢！");
        }
      } catch (err) {
        console.error("[PR] 查询失败:", err);
        await client.replyStream(frame, streamId, "查询 PR 列表失败，请稍后再试。", true);
      }
    },
  },
];

/** 路由消息：命中预设命令则执行，否则回退到 AI */
export async function route(frame: WsFrame, client: WSClient): Promise<void> {
  const raw = frame.body.text?.content ?? "";
  // 去掉群聊中 @机器人 的前缀，如 "@晓晓 我的PR" → "我的PR"
  const text = raw.replace(/^@\S+\s*/, "").trim();

  const command = commands.find((cmd) => cmd.match(text));
  if (command) {
    await command.handle(frame, client);
    return;
  }

  // 未命中任何命令，走 AI 流式回复
  const streamId = generateReqId("stream");
  let buffer = "";
  let lastSent = "";
  try {
    await streamChat(text, async (chunk) => {
      buffer += chunk;
      // 每累积 30 个字符发一次中间帧，减少请求频率
      if (buffer.length - lastSent.length >= 30) {
        await client.replyStream(frame, streamId, buffer, false);
        lastSent = buffer;
      }
    });
    // 发送最终帧（finish=true）
    await client.replyStream(frame, streamId, buffer, true);
  } catch (err) {
    console.error("[AI] 回复失败:", err);
    await client.replyStream(frame, streamId, "AI 回复失败，请稍后再试。", true);
  }
}
