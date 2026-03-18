import "dotenv/config";

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`环境变量 ${key} 未配置`);
  return val;
}

export const config = {
  botId: required("WECOM_BOT_ID"),
  secret: required("WECOM_BOT_SECRET"),
  botName: process.env.BOT_NAME ?? "晓晓",
  bitbucket: {
    baseUrl: required("BITBUCKET_BASE_URL"),
    token: required("BITBUCKET_TOKEN"),
  },
  ai: {
    baseUrl: required("AI_BASE_URL"),
    apiKey: required("AI_API_KEY"),
    model: process.env.AI_MODEL ?? "claude-sonnet-4-6",
  },
};
