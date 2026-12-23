import axios from "axios";
import {
  collectRecentActivity,
  type GitHubEvent,
  type GitHubProfile,
  type GitHubRepository,
  type RepositoryPage,
  type ResumeData,
} from "./resume-data";

const timeout = 12_000;

function userUrl(login: string) {
  return "https://api.github.com/users/" + encodeURIComponent(login);
}

export async function fetchRepositoryPage(
  login: string,
  page: number,
  signal: AbortSignal,
): Promise<RepositoryPage> {
  const response = await axios.get<GitHubRepository[]>(
    userUrl(login) + "/repos",
    {
      signal,
      timeout,
      params: { type: "owner", sort: "updated", per_page: 100, page },
    },
  );

  return {
    repositories: response.data,
    nextPage: /;\s*rel="next"/.test(response.headers.link ?? "")
      ? page + 1
      : null,
  };
}

export async function fetchPublicResume(
  login: string,
  signal: AbortSignal,
): Promise<ResumeData> {
  const [profile, repositoryPage] = await Promise.all([
    axios.get<GitHubProfile>(userUrl(login), { signal, timeout }),
    fetchRepositoryPage(login, 1, signal),
  ]);
  return { profile: profile.data, repositoryPage };
}

export async function fetchPublicActivity(login: string, signal: AbortSignal) {
  const response = await axios.get<GitHubEvent[]>(userUrl(login) + "/events", {
    signal,
    timeout,
    params: { per_page: 100 },
  });
  return collectRecentActivity(response.data);
}
