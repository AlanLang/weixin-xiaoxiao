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
  webhookKey: required("WECOM_WEBHOOK_KEY"),
  groupChatId: required("WECOM_GROUP_CHAT_ID"),
  weatherCityCode: process.env.WEATHER_CITY_CODE ?? "101190201",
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
