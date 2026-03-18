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
};
