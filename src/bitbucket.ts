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
  // API 的 role+username 过滤不可靠，客户端再过滤一次确保准确
  return data.values.filter((pr) => pr.author.user.name === username);
}


/** 将 PR 列表格式化为 Markdown 字符串 */
export function formatPRList(prs: BitbucketPR[], username: string): string {
  if (prs.length === 0) {
    return `${username} 在 duchamp 暂无开放中的 PR`;
  }

  return prs
    .map((pr) => `- [${pr.title}](${pr.links.self[0].href})`)
    .join("\n");
}
