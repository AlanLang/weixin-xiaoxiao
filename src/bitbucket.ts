import { config } from "./config";

interface BitbucketPR {
  id: number;
  title: string;
  state: "OPEN" | "MERGED" | "DECLINED";
  createdDate: number;
  updatedDate: number;
  author: { user: { name: string; displayName: string } };
  links: { self: { href: string }[] };
  reviewers: { user: { displayName: string }; approved: boolean }[];
  properties: { commentCount: number; openTaskCount: number };
}

interface BitbucketPageResponse {
  values: BitbucketPR[];
  size: number;
  isLastPage: boolean;
}

async function request<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${config.bitbucket.baseUrl}/rest/api/1.0${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${config.bitbucket.token}` },
  });
  if (!res.ok) throw new Error(`Bitbucket API ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** 获取 duchamp 仓库中指定用户的开放 PR 列表 */
export async function getUserOpenPRs(username: string): Promise<BitbucketPR[]> {
  const data = await request<BitbucketPageResponse>(
    "/projects/CHART/repos/duchamp/pull-requests",
    { state: "OPEN", role: "AUTHOR", username, limit: "50" }
  );
  return data.values;
}

function relativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "今天";
  if (days === 1) return "昨天";
  if (days < 30) return `${days} 天前`;
  const months = Math.floor(days / 30);
  return `${months} 个月前`;
}

/** 将 PR 列表格式化为 Markdown 字符串 */
export function formatPRList(prs: BitbucketPR[], username: string): string {
  if (prs.length === 0) {
    return `> 📭 **${username}** 在 duchamp 暂无开放中的 PR`;
  }

  const lines = [`## 📋 duchamp 开放 PR（${prs.length} 个）\n`];

  for (let i = 0; i < prs.length; i++) {
    const pr = prs[i];
    const url = pr.links.self[0].href;
    const approved = pr.reviewers.filter((r) => r.approved).length;
    const total = pr.reviewers.length;
    const hasOpenTask = pr.properties.openTaskCount > 0;

    const approvalIcon = approved === total && total > 0 ? "✅" : "🔄";
    const taskWarning = hasOpenTask ? `　⚠️ ${pr.properties.openTaskCount} 个待处理任务` : "";

    lines.push(
      `**${i + 1}.** [${pr.title}](${url})\n` +
      `🕐 ${relativeTime(pr.updatedDate)}更新　${approvalIcon} ${approved}/${total} 审批　💬 ${pr.properties.commentCount} 评论${taskWarning}\n`
    );
  }

  return lines.join("\n");
}
