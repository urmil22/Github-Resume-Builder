import type { Ref } from "react";
import type { FeaturedProject, GitHubProfile } from "./resume-data";

type PrintableResumeProps = {
  profile: GitHubProfile;
  projects: FeaturedProject[];
  example?: boolean;
  preview: boolean;
  titleRef: Ref<HTMLHeadingElement>;
};

export default function PrintableResume({
  profile,
  projects,
  example,
  preview,
  titleRef,
}: PrintableResumeProps) {
  const languages = [
    ...new Set(
      projects.map(({ repository }) => repository.language).filter(Boolean),
    ),
  ];

  return (
    <article
      className={preview ? "resume-print-page is-preview" : "resume-print-page"}
      aria-labelledby="resume-print-title"
    >
      <header className="resume-print-heading">
        {example && <p className="resume-print-meta">Example résumé</p>}
        <h1 id="resume-print-title" tabIndex={-1} ref={titleRef}>
          {profile.name || profile.login}
        </h1>
        <div className="resume-print-meta resume-print-contacts">
          {example ? (
            <span>@{profile.login}</span>
          ) : (
            <a href={"https://github.com/" + encodeURIComponent(profile.login)}>
              github.com/{profile.login}
            </a>
          )}
          {profile.location && <span>{profile.location}</span>}
        </div>
        {profile.bio && <p className="resume-print-bio">{profile.bio}</p>}
      </header>

      {projects.length > 0 && (
        <section aria-labelledby="resume-print-projects">
          <h2 id="resume-print-projects">Selected projects</h2>
          <ul className="resume-print-list">
            {projects.map(({ repository, contribution }) => (
              <li key={repository.id}>
                <h3>
                  {repository.html_url ? (
                    <a href={repository.html_url}>{repository.name}</a>
                  ) : (
                    repository.name
                  )}
                </h3>
                {(contribution.trim() || repository.description) && (
                  <p>{contribution.trim() || repository.description}</p>
                )}
                {repository.language && (
                  <p className="resume-print-meta">{repository.language}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {languages.length > 0 && (
        <section aria-labelledby="resume-print-languages">
          <h2 id="resume-print-languages">Languages</h2>
          <p>{languages.join(", ")}</p>
        </section>
      )}
    </article>
  );
}
