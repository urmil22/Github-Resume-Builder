import { format, subDays } from "date-fns";
import type { Activity, ResumeData } from "./resume-data";

export const validHandle = (name: string) =>
  /^[a-z\d][a-z\d-]{0,38}$/i.test(name);

export function analyze(result: ResumeData) {
  const { profile, repositoryPage } = result;
  const repos = [...repositoryPage.repositories].sort(
    (a, b) => b.stargazers_count - a.stargazers_count,
  );
  const languages = new Map<string, number>();
  for (const { language } of repos) {
    if (language) languages.set(language, (languages.get(language) ?? 0) + 1);
  }
  const ranked = [...languages].sort((a, b) => b[1] - a[1]);
  const [favorite, count] = ranked[0] ?? [];
  const stars = repos.reduce((total, r) => total + r.stargazers_count, 0);
  const forks = repos.reduce((total, r) => total + r.forks_count, 0);
  const best = repos[0];
  const [type, caption, story] = !repos.length
    ? [
        "Explorer",
        "Ready for launch",
        "No public repositories yet. Your first side quest is wide open.",
      ]
    : ranked.length >= 3
      ? [
          "Tinkerer",
          "Side quest specialist",
          `You’ve tried ${ranked.length} languages across your repos. One more side project couldn’t hurt, right?`,
        ]
      : stars >= 100
        ? [
            "Magnet",
            "Crowd favorite",
            `Your repositories collected ${stars.toLocaleString()} stars. Someone out there keeps hitting that star button.`,
          ]
        : favorite
          ? [
              "Specialist",
              favorite + " enthusiast",
              `${favorite} leads your projects. You know which tool you’re reaching for first.`,
            ]
          : [
              "Collector",
              "Repository curator",
              "Your public projects keep their favorite language a mystery.",
            ];
  const facts = [
    `You joined GitHub in ${profile.created_at.slice(0, 4)}. That’s where this adventure began.`,
    `${profile.followers.toLocaleString()} people follow your GitHub adventures.`,
    `Your public repo count is ${profile.public_repos.toLocaleString()}.`,
  ];
  if (favorite)
    facts.unshift(
      `${favorite} is the main language in ${count} of the ${repos.length} repos we checked.`,
    );
  if (forks)
    facts.unshift(
      `Your projects have been forked ${forks} times. More branches for the family tree!`,
    );
  if (best?.stargazers_count)
    facts.unshift(
      `${best.name} leads the pack with ${best.stargazers_count.toLocaleString()} stars.`,
    );
  return {
    profile,
    type,
    caption,
    story,
    facts,
    stars,
    ranked,
    favorite,
    best,
    repos,
    partial: !!repositoryPage.nextPage,
  };
}
export type Player = ReturnType<typeof analyze>;

export function activityWindow(activity: Activity, today = new Date()) {
  const days = Array.from({ length: 28 }, (_, index) => {
    const date = format(subDays(today, 27 - index), "yyyy-MM-dd");
    return { date, events: activity.daily[date] ?? 0 };
  });
  let streak = 0;
  for (let i = days.length - 1; i >= 0 && days[i].events > 0; i--) streak++;
  return { days, streak, active: days.filter((day) => day.events > 0).length };
}
export type WindowStats = ReturnType<typeof activityWindow> | null | undefined;

export const streakLabel = (activity: WindowStats) =>
  activity
    ? activity.streak + "d"
    : activity === null
      ? "Unavailable"
      : "Loading…";
