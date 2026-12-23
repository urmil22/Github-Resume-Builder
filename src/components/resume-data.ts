import { eachDayOfInterval, format, subDays, subMonths } from "date-fns";

export type GitHubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
  avatar_url?: string;
};

export type GitHubRepository = {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork?: boolean;
  archived?: boolean;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
};

export type GitHubEvent = {
  created_at: string;
  type: string;
};

export const activityKinds = [
  { type: "PushEvent", label: "Pushes" },
  { type: "PullRequestEvent", label: "Pull requests" },
  { type: "IssuesEvent", label: "Issues" },
  { type: "CreateEvent", label: "Created" },
] as const;

type ActivityType = (typeof activityKinds)[number]["type"];

export type Activity = {
  daily: Record<string, number>;
  types: Record<ActivityType, number>;
};

export type ResumeData = {
  profile: GitHubProfile;
  repositoryPage: RepositoryPage;
  exampleActivity?: Activity;
  isExample?: boolean;
};

export type RepositoryPage = {
  repositories: GitHubRepository[];
  nextPage: number | null;
};

export type FeaturedProject = {
  repository: GitHubRepository;
  contribution: string;
};

export const maxFeaturedProjects = 5;

export function suggestProjects(
  repositories: GitHubRepository[],
): FeaturedProject[] {
  const originals = repositories.filter(
    (repository) => !repository.fork && !repository.archived,
  );
  return [...(originals.length ? originals : repositories)]
    .sort((left, right) => right.stargazers_count - left.stargazers_count)
    .slice(0, 3)
    .map((repository) => ({ repository, contribution: "" }));
}

export function collectRecentActivity(
  events: GitHubEvent[],
  today = new Date(),
): Activity {
  const cutoff = subMonths(today, 1);
  const daily: Record<string, number> = Object.fromEntries(
    eachDayOfInterval({ start: cutoff, end: today }).map((day) => [
      format(day, "yyyy-MM-dd"),
      0,
    ]),
  );
  const types = {
    PushEvent: 0,
    PullRequestEvent: 0,
    IssuesEvent: 0,
    CreateEvent: 0,
  };

  for (const event of events) {
    const date = new Date(event.created_at);
    if (!(date > cutoff && date <= today)) continue;

    daily[format(date, "yyyy-MM-dd")]++;
    const kind = activityKinds.find(({ type }) => type === event.type);
    if (kind) types[kind.type]++;
  }

  return { daily, types };
}

export const exampleProfile: GitHubProfile = {
  login: "alexmorgan",
  name: "Alex Morgan",
  bio: "Building tools for the open web.",
  location: "Bengaluru, India",
  followers: 342,
  following: 91,
  public_repos: 24,
  created_at: "2018-08-14T00:00:00Z",
};

export const exampleRepositories: GitHubRepository[] = [
  {
    id: 1,
    name: "atlas-ui",
    description: "Accessible React components for data-heavy products.",
    language: "TypeScript",
    stargazers_count: 128,
    forks_count: 18,
  },
  {
    id: 2,
    name: "query-kit",
    description: "A small toolkit for composing database queries.",
    language: "Go",
    stargazers_count: 76,
    forks_count: 9,
  },
  {
    id: 3,
    name: "docsprint",
    description: "A static site generator for project documentation.",
    language: "JavaScript",
    stargazers_count: 41,
    forks_count: 6,
  },
  {
    id: 4,
    name: "contrast-lab",
    description: "A color contrast checker for design teams.",
    language: "TypeScript",
    stargazers_count: 18,
    forks_count: 3,
  },
];

export function createExampleResume(): ResumeData {
  const today = new Date();
  const eventsPerDay = [
    1, 3, 0, 2, 1, 4, 0, 0, 2, 1, 0, 5, 1, 2, 0, 3, 1, 0, 3, 1, 1, 4, 0, 2, 1,
    2, 1, 3, 2, 1,
  ];
  const daily = Object.fromEntries(
    eventsPerDay.map((count, index) => [
      format(subDays(today, eventsPerDay.length - index - 1), "yyyy-MM-dd"),
      count,
    ]),
  );

  return {
    profile: exampleProfile,
    repositoryPage: { repositories: exampleRepositories, nextPage: null },
    exampleActivity: {
      daily,
      types: {
        PushEvent: 27,
        PullRequestEvent: 10,
        IssuesEvent: 5,
        CreateEvent: 2,
      },
    },
    isExample: true,
  };
}
