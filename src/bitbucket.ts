import { config } from "./config";

interface BitbucketPR {
  id: number;
  title: string;
  state: "OPEN" | "MERGED" | "DECLINED";
  createdDate: number;
  updatedDate: number;
  author: { user: { name: string; displayName: string } };
  links: { self: { href: string }[] };
  reviewers: { user: { name: string; displayName: string }; approved: boolean }[];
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

const REPOS = [
  "/projects/CHART/repos/duchamp/pull-requests",
  "/projects/FXDATA/repos/fx-data-web/pull-requests",
];

/** 获取多个仓库中指定用户的开放 PR 列表 */
export async function getUserOpenPRs(username: string): Promise<BitbucketPR[]> {
  const results = await Promise.all(
    REPOS.map((repo) =>
      request<BitbucketPageResponse>(repo, { state: "OPEN", role: "AUTHOR", username, limit: "50" })
        .then((data) => data.values.filter((pr) => pr.author.user.name === username))
    )
  );
  return results.flat();
}


// 需要被 @-mention 的候选 reviewer 名单
const ELIGIBLE_REVIEWERS = new Set(["alan", "Kira", "Frank.Qiu", "wei"]);

/** 从 PR 列表中提取需要被 @ 的 reviewer（排除 PR 作者本人） */
export function getReviewersToMention(prs: BitbucketPR[]): string[] {
  const toMention = new Set<string>();
  for (const pr of prs) {
    const authorName = pr.author.user.name;
    for (const reviewer of pr.reviewers) {
      const name = reviewer.user.name;
      if (ELIGIBLE_REVIEWERS.has(name) && name !== authorName && !reviewer.approved) {
        toMention.add(name);
      }
    }
  }
  return [...toMention];
}

/** 将 PR 列表格式化为 Markdown 字符串 */
export function formatPRList(prs: BitbucketPR[], username: string): string {
  if (prs.length === 0) {
    return `${username} 暂无开放中的 PR`;
  }

  const header = `**${username}** 有 **${prs.length}** 条 PR 请大家及时审核`;
  const list = prs.map((pr) => `- [${pr.title}](${pr.links.self[0].href})`).join("\n");
  return `${header}\n${list}`;
}
