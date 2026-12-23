import { useEffect, useRef, useState, type Ref, type FormEvent } from "react";
import Image from "next/image";
import {
  Orbit,
  Trophy,
  Swords,
  IdCard,
  ArrowUpRight,
  Flame,
  Dices,
  Shuffle,
  Star,
  Braces,
  Link,
} from "lucide-react";
import {
  activityWindow,
  analyze,
  streakLabel,
  validHandle,
  type Player,
  type WindowStats,
} from "./club-data";
import { fetchPublicActivity, fetchPublicResume } from "./github-resume";
import { type ResumeData } from "./resume-data";
import DeveloperCard from "./DeveloperCard";
import "./ResumeBox.css";

const tabs = [
  ["My vibe", Orbit],
  ["Badges", Trophy],
  ["Compare", Swords],
  ["Dev card", IdCard],
] as const;

function Bot() {
  return (
    <Image
      src="/club-bot.svg"
      width={300}
      height={250}
      unoptimized
      className="bot"
      alt=""
    />
  );
}

function useActivity(result: ResumeData | null) {
  const [loaded, setLoaded] = useState<{ login: string; stats: WindowStats }>();
  useEffect(() => {
    if (!result || result.exampleActivity) return;
    const controller = new AbortController();
    const login = result.profile.login;
    fetchPublicActivity(login, controller.signal)
      .then((activity) => {
        if (!controller.signal.aborted)
          setLoaded({ login, stats: activityWindow(activity) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ login, stats: null });
      });
    return () => controller.abort();
  }, [result]);
  if (result?.exampleActivity) return activityWindow(result.exampleActivity);
  return loaded && loaded.login === result?.profile.login
    ? loaded.stats
    : undefined;
}

type Props = { player: Player; activity: WindowStats };
function Badges({ player, activity }: Props) {
  const [selected, setSelected] = useState(0);
  const badges = [
    {
      name: "On fire",
      icon: Flame,
      color: "#ffac70",
      goal: "7 active days in a row",
      earned: (activity?.streak ?? 0) >= 7,
      detail: activity
        ? `Current streak covers ${activity.streak} days. Active on ${activity.active} of the last 28 days.`
        : activity === null
          ? "Public activity is unavailable."
          : "Loading activity…",
    },
    {
      name: "Star catcher",
      icon: Star,
      color: "#ffd679",
      goal: "100 stars on one repo",
      earned: (player.best?.stargazers_count ?? 0) >= 100,
      detail: player.best
        ? `${player.best.name} leads the pack with ${player.best.stargazers_count} stars.`
        : "Publish a repository to start collecting stars.",
    },
    {
      name: "Polyglot",
      icon: Braces,
      color: "#bfce98",
      goal: "6 primary languages",
      earned: player.ranked.length >= 6,
      detail:
        player.ranked.map(([lang]) => lang).join(" · ") ||
        "No primary languages found.",
    },
  ];
  const current = badges[selected];
  return (
    <>
      <p className="tag">
        @{player.profile.login} · {badges.filter((b) => b.earned).length} of 3
        unlocked
      </p>
      <h1>
        Trophy <em>shelf.</em>
      </h1>
      <div className="shelf">
        {badges.map(({ name, icon: Icon, color, goal, earned }, i) => (
          <button
            className="prize"
            key={name}
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
          >
            <span className="medal" style={{ background: color }}>
              <Icon />
            </span>
            <b>{name}</b>
            <small>
              {goal} · {earned ? "Unlocked" : "Goal"}
            </small>
          </button>
        ))}
      </div>
      <div className="activity" aria-live="polite">
        <h2>{current.name}</h2>
        <p>{current.detail}</p>
        {selected === 0 && activity && (
          <>
            <div className="days">
              {activity.days.map(({ date, events }, i) => (
                <span
                  key={date}
                  title={date + " · " + events + " events"}
                  className={
                    i >= 28 - activity.streak ? "run" : events ? "on" : ""
                  }
                />
              ))}
            </div>
            <div className="row between">
              <small>27 days ago</small>
              <small>Today</small>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Compare({ player, activity, example }: { example: boolean } & Props) {
  const [name, setName] = useState("");
  const [friend, setFriend] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const stats = useActivity(friend);
  useEffect(() => () => controller.current?.abort(), []);
  async function compare(event: FormEvent) {
    event.preventDefault();
    const login = name.trim().replace(/^@/, "");
    if (!validHandle(login)) return setError("Enter a valid GitHub username.");
    if (!example && login.toLowerCase() === player.profile.login.toLowerCase())
      return setError("Choose a different GitHub account.");
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    try {
      const data = await fetchPublicResume(login, request.signal);
      if (!request.signal.aborted) setFriend(data);
    } catch {
      if (!request.signal.aborted)
        setError(
          "Couldn’t load that profile. Check the username or try again later.",
        );
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }
  const other = friend ? analyze(friend) : null;
  const rows = other
    ? [
        [
          player.profile.public_repos,
          "Public repos",
          other.profile.public_repos,
        ],
        [
          player.stars + (player.partial ? "+" : ""),
          "Stars earned",
          other.stars + (other.partial ? "+" : ""),
        ],
        [streakLabel(activity), "Activity streak", streakLabel(stats)],
        [player.favorite ?? "—", "Top language", other.favorite ?? "—"],
      ]
    : [];
  return (
    <>
      <h1>
        Friendly <em>rivalry.</em>
      </h1>
      <form className="row space" onSubmit={compare}>
        <input
          aria-label="Friend’s GitHub username"
          placeholder="Friend’s GitHub username"
          value={name}
          autoCapitalize="none"
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          readOnly={loading}
        />
        <button className="solid" disabled={loading}>
          {loading ? "Loading…" : "Compare profiles"}
        </button>
      </form>
      {error && (
        <p role="alert" className="note">
          {error}
        </p>
      )}
      <div className="versus">
        {[player, other].map((person, i) => (
          <div className="player" key={i}>
            <Bot />
            <div>
              <h2>
                {person?.profile.name || person?.profile.login || "Your rival"}
              </h2>
              <small>
                {person
                  ? "@" + person.profile.login + " · The " + person.type
                  : "Enter a username above"}
              </small>
            </div>
          </div>
        ))}
      </div>
      {other && (
        <>
          {rows.map(([a, title, b]) => (
            <div className="line" key={title}>
              <b>{a}</b>
              {title}
              <b>{b}</b>
            </div>
          ))}
          {other.partial && (
            <p className="note">
              Friend’s stats use the 100 most recently updated repos.
            </p>
          )}
          <div className="activity space">
            <h2>Team-up idea</h2>
            <p>
              {player.favorite &&
              other.favorite &&
              player.favorite !== other.favorite
                ? `Build a weekend project with ${player.favorite} and ${other.favorite}. Try a tiny game with a shared leaderboard.`
                : "Pair up on a tiny game. One of you designs the levels, the other builds the controls."}
            </p>
          </div>
        </>
      )}
    </>
  );
}

export default function ResumeBox({
  result,
  titleRef,
}: {
  result: ResumeData;
  titleRef: Ref<HTMLHeadingElement>;
}) {
  const player = analyze(result);
  const activity = useActivity(result);
  const [tab, setTab] = useState(0);
  const [fact, setFact] = useState(0);
  const [share, setShare] = useState("");
  const {
    profile,
    story,
    type,
    caption,
    facts,
    stars,
    ranked,
    repos,
    partial,
  } = player;
  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("user", profile.login);
    try {
      await navigator.clipboard.writeText(url.href);
      setShare("Link copied");
    } catch {
      setShare(url.href);
    }
  }
  return (
    <div className="club">
      <div className="row between">
        <nav aria-label="GitHub Resume Builder">
          {tabs.map(([name, Icon], index) => (
            <button
              key={name}
              aria-pressed={tab === index}
              onClick={() => setTab(index)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        {result.isExample ? (
          <small>Example profile</small>
        ) : (
          <button onClick={copyLink}>
            <Link />
            Share profile
          </button>
        )}
      </div>
      {share && (
        <p className="note" role="status">
          {share}
        </p>
      )}
      <div className="content">
        <section hidden={tab !== 0}>
          <div className="duo">
            <div>
              <p className="tag">
                {profile.name || profile.login} ·{" "}
                {result.isExample ? (
                  "Example"
                ) : (
                  <a href={"https://github.com/" + profile.login}>
                    @{profile.login}
                  </a>
                )}
              </p>
              <h1 ref={titleRef} tabIndex={-1}>
                The <em>{type}.</em>
              </h1>
              <p className="intro">{story}</p>
              <div className="row">
                <button className="solid" onClick={() => setTab(3)}>
                  Get my card <ArrowUpRight />
                </button>
                <button onClick={() => setTab(1)}>
                  <Flame />
                  {activity ? activity.streak + "-day streak" : "My badges"}
                </button>
              </div>
              <div className="stats">
                <div>
                  <b>{profile.public_repos}</b>
                  <small>Public repos</small>
                </div>
                <div>
                  <b>
                    {stars.toLocaleString()}
                    {partial ? "+" : ""}
                  </b>
                  <small>Stars earned</small>
                </div>
                <div>
                  <b>{ranked.length}</b>
                  <small>Languages</small>
                </div>
              </div>
            </div>
            <div className="poster">
              <Bot />
              <span className="mono">✦ {caption.toUpperCase()} ✦</span>
            </div>
          </div>
          <div className="fact">
            <span className="dice">
              <Dices />
            </span>
            <div>
              <p className="tag">Fun fact</p>
              <p aria-live="polite">{facts[fact]}</p>
            </div>
            <button
              onClick={() =>
                setFact(
                  (i) =>
                    (i + 1 + Math.floor(Math.random() * (facts.length - 1))) %
                    facts.length,
                )
              }
            >
              <Shuffle />
              Another fact
            </button>
          </div>
          {repos.length > 0 && (
            <div className="duo space highlights">
              <div>
                <h2>Top projects</h2>
                {repos.slice(0, 3).map((repo) => (
                  <p key={repo.id} className="note">
                    {repo.html_url ? (
                      <a href={repo.html_url} target="_blank" rel="noreferrer">
                        {repo.name} ↗
                      </a>
                    ) : (
                      repo.name
                    )}{" "}
                    · ★ {repo.stargazers_count}
                  </p>
                ))}
              </div>
              <div>
                <h2>Languages</h2>
                <p className="note">
                  {ranked
                    .slice(0, 6)
                    .map(([lang, n]) => lang + " × " + n)
                    .join(" · ") || "None detected"}
                </p>
              </div>
            </div>
          )}
        </section>
        <section hidden={tab !== 1}>
          <Badges player={player} activity={activity} />
        </section>
        <section hidden={tab !== 2}>
          <Compare
            player={player}
            activity={activity}
            example={!!result.isExample}
          />
        </section>
        <section hidden={tab !== 3}>
          <DeveloperCard player={player} activity={activity} />
        </section>
        {partial && (
          <p className="note">
            Stars, languages and projects reflect the 100 most recently updated
            repositories.
          </p>
        )}
        {tab !== 0 && (
          <p className="note">
            Streaks count consecutive days through today in the last 28 days,
            using up to 100 recent public events. Busy profiles may have shorter
            visible histories.
          </p>
        )}
      </div>
    </div>
  );
}
