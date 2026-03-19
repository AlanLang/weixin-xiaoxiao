import { config } from "./config";

const WEBHOOK_URL = `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${config.webhookKey}`;

/** 通过群机器人 Webhook 发送文本消息 */
export async function sendText(content: string): Promise<void> {
  const res = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ msgtype: "text", text: { content } }),
  });

  if (!res.ok) {
    throw new Error(`Webhook 发送失败: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { errcode: number; errmsg: string };
  if (data.errcode !== 0) {
    throw new Error(`Webhook 返回错误: ${data.errcode} ${data.errmsg}`);
  }
}

/** 通过群机器人 Webhook 发送 @ 通知 */
export async function sendMention(mentionedList: string[], content: string): Promise<void> {
  if (mentionedList.length === 0) return;

  const res = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      msgtype: "text",
      text: { content, mentioned_list: mentionedList },
    }),
  });

  if (!res.ok) {
    throw new Error(`Webhook 发送失败: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { errcode: number; errmsg: string };
  if (data.errcode !== 0) {
    throw new Error(`Webhook 返回错误: ${data.errcode} ${data.errmsg}`);
  }
}
