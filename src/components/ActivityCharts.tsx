import { useEffect, useState } from "react";
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";
import { format, parseISO } from "date-fns";
import { activityKinds, type Activity } from "./resume-data";

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

export default function ActivityCharts({ activity }: { activity: Activity }) {
  const [dark, setDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );

  useEffect(() => {
    const theme = matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setDark(event.matches);
    theme.addEventListener("change", onChange);
    return () => theme.removeEventListener("change", onChange);
  }, []);

  const accent = dark ? "#ffb299" : "#9e402a";
  const text = dark ? "#dec0b4" : "#6c4f47";
  const grid = dark ? "#5b443a" : "#e8d7ca";
  const series = dark
    ? [accent, "#ecc979", "#bac68c", "#c9aaa1"]
    : [accent, "#a7742c", "#637249", "#856b65"];
  const dates = Object.keys(activity.daily);
  const breakdown = activityKinds.map(({ type, label }) => ({
    label,
    count: activity.types[type],
  }));
  const hasBreakdown = breakdown.some(({ count }) => count > 0);
  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        ticks: { color: text, maxTicksLimit: 4, maxRotation: 0 },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: text, precision: 0, maxTicksLimit: 5 },
        grid: { color: grid },
      },
    },
  };

  return (
    <div className="resume-charts">
      <figure>
        <figcaption>Public events by day</figcaption>
        <div className="resume-chart">
          <Line
            aria-label="Daily public GitHub activity over the past month"
            role="img"
            options={options}
            data={{
              labels: dates.map((date) => format(parseISO(date), "MMM d")),
              datasets: [
                {
                  label: "Public events",
                  data: dates.map((date) => activity.daily[date]),
                  borderColor: accent,
                  backgroundColor: accent,
                  borderWidth: 2,
                  pointRadius: 1.5,
                },
              ],
            }}
          />
        </div>
      </figure>
      {hasBreakdown && (
        <figure>
          <figcaption>Common event types</figcaption>
          <div className="resume-chart resume-chart-doughnut">
            <Doughnut
              aria-label="Breakdown of common GitHub event types"
              role="img"
              options={{
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
              }}
              data={{
                labels: breakdown.map(({ label }) => label),
                datasets: [
                  {
                    data: breakdown.map(({ count }) => count),
                    backgroundColor: series,
                    borderWidth: 0,
                  },
                ],
              }}
            />
          </div>
          <ul className="resume-chart-legend">
            {breakdown.map(({ label, count }, index) => (
              <li key={label}>
                <span
                  style={{ backgroundColor: series[index] }}
                  aria-hidden="true"
                />
                {label} <strong>{count}</strong>
              </li>
            ))}
          </ul>
        </figure>
      )}
    </div>
  );
}
