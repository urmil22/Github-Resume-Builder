import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { fetchPublicActivity } from "./github-resume";
import type { Activity } from "./resume-data";

const ActivityCharts = dynamic(() => import("./ActivityCharts"), {
  loading: () => (
    <p className="resume-detail" role="status">
      Loading activity charts…
    </p>
  ),
});

export default function ResumeActivity({
  login,
  exampleActivity,
}: {
  login: string;
  exampleActivity?: Activity;
}) {
  const [activity, setActivity] = useState<Activity | null | undefined>(
    exampleActivity,
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (exampleActivity) return;

    const controller = new AbortController();
    fetchPublicActivity(login, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setActivity(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setActivity(null);
      });
    return () => controller.abort();
  }, [login, exampleActivity]);

  const eventCount = activity
    ? Object.values(activity.daily).reduce((total, count) => total + count, 0)
    : 0;

  return (
    <section
      className="resume-activity"
      aria-labelledby="resume-activity-title"
    >
      <h2 id="resume-activity-title">Recent activity</h2>
      {activity === undefined && (
        <p className="resume-detail resume-section-note" role="status">
          Loading public activity…
        </p>
      )}
      {activity === null && (
        <p className="resume-detail resume-section-note">
          Recent activity is temporarily unavailable.
        </p>
      )}
      {activity &&
        (eventCount > 0 ? (
          <>
            <p className="resume-detail resume-section-note">
              {eventCount} public {eventCount === 1 ? "event" : "events"} in the
              past month
            </p>
            <details
              onToggle={(event) => setExpanded(event.currentTarget.open)}
            >
              <summary>View activity charts</summary>
              {expanded && <ActivityCharts activity={activity} />}
            </details>
          </>
        ) : (
          <p className="resume-detail resume-section-note">
            No recent public activity.
          </p>
        ))}
    </section>
  );
}
