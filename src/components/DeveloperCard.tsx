import { useState } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import { streakLabel, type Player, type WindowStats } from "./club-data";

async function renderCard(who: string, type: string, stats: string) {
  const robot = new window.Image();
  robot.src = "/club-bot.svg";
  await robot.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1100;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const gradient = ctx.createLinearGradient(900, 0, 0, 1100);
  gradient.addColorStop(0, "#672c24");
  gradient.addColorStop(0.65, "#af4930");
  gradient.addColorStop(1, "#dc8857");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 900, 1100);
  ctx.strokeStyle = "#fff0c926";
  for (let i = 0; i < 1100; i += 50) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1100);
    ctx.moveTo(0, i);
    ctx.lineTo(900, i);
    ctx.stroke();
  }
  ctx.strokeStyle = "#ffebbd";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 836, 1036);
  ctx.fillStyle = "#fff4e2";
  ctx.textAlign = "center";
  ctx.font = "bold 28px monospace";
  ctx.fillText("GitHub Resume Builder", 450, 110);
  ctx.font = "32px system-ui";
  ctx.fillText(who, 450, 182, 740);
  ctx.drawImage(robot, 120, 190, 660, 550);
  ctx.font = "italic 100px Georgia, serif";
  ctx.fillText("The " + type, 450, stats ? 835 : 900, 760);
  if (stats) {
    ctx.fillRect(105, 895, 690, 2);
    ctx.font = "bold 32px system-ui";
    ctx.fillText(stats, 450, 980, 740);
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/png",
    ),
  );
}

export default function DeveloperCard({
  player,
  activity,
}: {
  player: Player;
  activity: WindowStats;
}) {
  const [showName, setName] = useState(true);
  const [showStats, setStats] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const { profile, type, stars, partial } = player;
  const who =
    (showName && profile.name ? profile.name + " · " : "") +
    "@" +
    profile.login;
  const stats = [
    profile.public_repos + " repos",
    stars + (partial ? "+" : "") + " stars",
  ];
  if (activity) stats.push(streakLabel(activity) + " streak");
  async function download() {
    setBusy(true);
    setStatus("");
    try {
      const png = await renderCard(
        who,
        type,
        showStats ? stats.join("   ·   ") : "",
      );
      const url = URL.createObjectURL(png);
      const link = document.createElement("a");
      link.href = url;
      link.download = profile.login + "-github-resume-builder.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setStatus("PNG ready · 900 × 1100");
    } catch {
      setStatus("Couldn’t create your card. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="duo">
      <div>
        <p className="tag">GitHub Resume Builder collectible</p>
        <h1>
          Developer <em>card.</em>
        </h1>
        <p className="intro">
          A pocket-sized souvenir of your GitHub adventures.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={showName}
            onChange={(e) => setName(e.target.checked)}
          />{" "}
          Show my name
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={showStats}
            onChange={(e) => setStats(e.target.checked)}
          />{" "}
          Include GitHub stats
        </label>
        <button
          className="solid space"
          onClick={download}
          disabled={busy || (showStats && activity === undefined)}
        >
          <Download />
          {busy ? "Creating…" : "Download card"}
        </button>
        <p className="note" role="status">
          {status || "PNG · 900 × 1100"}
        </p>
      </div>
      <div className="poster pocket">
        <strong>GitHub Resume Builder</strong>
        <span className="mono">{who}</span>
        <Image
          className="bot"
          alt=""
          src="/club-bot.svg"
          width={300}
          height={250}
          unoptimized
        />
        <h2>The {type}</h2>
        {showStats && (
          <div className="row">
            {stats.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
