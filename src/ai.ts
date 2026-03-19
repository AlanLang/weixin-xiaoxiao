import OpenAI from "openai";
import { config } from "./config";

const client = new OpenAI({
  baseURL: config.ai.baseUrl,
  apiKey: config.ai.apiKey,
});

const SYSTEM_PROMPT = `你是晓晓，一个在企业微信里帮助团队成员的 AI 助手。
回答简洁专业，用中文回复，除非用户用其他语言提问。`;

/** 单次调用 AI，返回完整回复 */
export async function chat(message: string, systemPrompt?: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: config.ai.model,
    messages: [
      { role: "system", content: systemPrompt ?? SYSTEM_PROMPT },
      { role: "user", content: message },
    ],
  });
  return response.choices[0]?.message?.content ?? "";
}

/** 流式调用 AI，通过 onChunk 逐块回调内容 */
export async function streamChat(
  message: string,
  onChunk: (text: string) => void
): Promise<void> {
  const stream = await client.chat.completions.create({
    model: config.ai.model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ],
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) onChunk(text);
  }
}
