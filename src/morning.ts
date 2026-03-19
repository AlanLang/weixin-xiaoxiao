import type { WSClient } from "@wecom/aibot-node-sdk";
import { config } from "./config";
import { chat } from "./ai";

interface WeatherForecast {
  type: string;
  high: string;
  low: string;
}

interface HolidayInfo {
  name: string;
  holiday: boolean; // true=法定假日, false=调休工作日
}

async function getWeather(): Promise<WeatherForecast | null> {
  try {
    const res = await fetch(`http://t.weather.sojson.com/api/weather/city/${config.weatherCityCode}`);
    const data = (await res.json()) as any;
    if (data.status !== 200) return null;
    const f = data.data.forecast[0];
    return { type: f.type, high: f.high, low: f.low };
  } catch (err) {
    console.warn("[早安] 天气获取失败:", err);
    return null;
  }
}

async function getHoliday(): Promise<HolidayInfo | null> {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const res = await fetch(`https://timor.tech/api/holiday/year/${year}-${month}`);
    const data = (await res.json()) as any;
    const info = data.holiday?.[`${month}-${day}`];
    if (!info) return null;
    return { name: info.name, holiday: info.holiday };
  } catch (err) {
    console.warn("[早安] 节假日获取失败:", err);
    return null;
  }
}

async function generateGreeting(weather: WeatherForecast | null, holiday: HolidayInfo | null): Promise<string> {
  const parts: string[] = [];
  if (weather) parts.push(`天气：${weather.type}，${weather.high}，${weather.low}`);
  if (holiday) {
    parts.push(holiday.holiday ? `今天是【${holiday.name}】法定假日` : `今天是${holiday.name}假期的调休工作日`);
  }

  const context = parts.length > 0 ? parts.join("；") : "普通工作日";

  return chat(
    `请根据以下信息写一段早安问候，发给公司团队，风格俏皮活泼，适当使用 emoji，100 字以内。根据天气给出穿衣或出行小建议，节假日要特别提一下。\n\n${context}`,
    "你是晓晓，一个可爱有活力的企业微信机器人助手。"
  );
}

export async function sendMorningGreeting(client: WSClient): Promise<void> {
  console.log("[早安] 开始生成早安问候...");

  const [weather, holiday] = await Promise.all([getWeather(), getHoliday()]);
  const greeting = await generateGreeting(weather, holiday);

  const lines: string[] = [];
  if (weather) lines.push(`🌤️ **今日天气**：${weather.type} | ${weather.high} | ${weather.low}`);
  if (holiday) {
    lines.push(holiday.holiday ? `🎉 **今天是【${holiday.name}】假期，好好休息！**` : `📅 **注意**：今天是${holiday.name}假期调休，记得上班哦～`);
  }
  lines.push("", greeting);

  await client.sendMessage(config.groupChatId, {
    msgtype: "markdown",
    markdown: { content: lines.join("\n") },
  });

  console.log("[早安] 问候已发送");
}

/** 每天 9:00 定时发送早安问候 */
export function scheduleMorningGreeting(fn: () => void): void {
  import("node-cron").then(({ schedule }) => {
    schedule("0 9 * * *", fn, { timezone: "Asia/Shanghai" });
    console.log("[早安] 定时任务已注册，每天 09:00 发送问候");
  });
}
