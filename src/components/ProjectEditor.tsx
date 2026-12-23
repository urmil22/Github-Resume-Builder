import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { fetchRepositoryPage } from "./github-resume";
import {
  maxFeaturedProjects,
  type FeaturedProject,
  type GitHubRepository,
  type RepositoryPage,
} from "./resume-data";

type ProjectEditorProps = {
  login: string;
  projects: FeaturedProject[];
  catalog: RepositoryPage;
  onCatalogChange: (catalog: RepositoryPage) => void;
  onSave: (projects: FeaturedProject[]) => void;
  onCancel: () => void;
};

export default function ProjectEditor({
  login,
  projects,
  catalog,
  onCatalogChange,
  onSave,
  onCancel,
}: ProjectEditorProps) {
  const [draft, setDraft] = useState(projects);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const selected = new Set(draft.map((project) => project.repository.id));
  const searchTerm = filter.trim().toLowerCase();
  const matching = catalog.repositories.filter((repository) =>
    repository.name.toLowerCase().includes(searchTerm),
  );

  useEffect(() => {
    search.current?.focus();
    return () => request.current?.abort();
  }, []);

  function toggle(repository: GitHubRepository, checked: boolean) {
    setDraft((current) => {
      if (!checked)
        return current.filter(
          (project) => project.repository.id !== repository.id,
        );
      if (
        current.length >= maxFeaturedProjects ||
        current.some((project) => project.repository.id === repository.id)
      ) {
        return current;
      }
      return [...current, { repository, contribution: "" }];
    });
  }

  function move(index: number, offset: number) {
    setDraft((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const reordered = [...current];
      const [project] = reordered.splice(index, 1);
      reordered.splice(target, 0, project);
      return reordered;
    });
  }

  async function loadMore() {
    if (!catalog.nextPage || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");

    try {
      const page = await fetchRepositoryPage(
        login,
        catalog.nextPage,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      const known = new Set(
        catalog.repositories.map((repository) => repository.id),
      );
      onCatalogChange({
        repositories: [
          ...catalog.repositories,
          ...page.repositories.filter(
            (repository) => !known.has(repository.id),
          ),
        ],
        nextPage: page.nextPage,
      });
    } catch {
      if (!controller.signal.aborted)
        setError("Couldn’t load more repositories. Try again.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <section
      className="resume-panel resume-editor"
      aria-labelledby="resume-editor-title"
    >
      <header>
        <h2 id="resume-editor-title">Choose projects</h2>
        <p className="resume-detail">
          Feature up to {maxFeaturedProjects} repositories and add a short note
          about your work on each.
        </p>
      </header>

      <div className="resume-editor-columns">
        <div>
          <label
            className="resume-editor-label"
            htmlFor="resume-repository-filter"
          >
            Find a repository
          </label>
          <div className="resume-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              id="resume-repository-filter"
              ref={search}
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          <ul
            className="resume-picker-list"
            aria-label="Available repositories"
          >
            {matching.map((repository) => {
              const checked = selected.has(repository.id);
              return (
                <li key={repository.id}>
                  <label className="resume-picker-option">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={
                        !checked && draft.length === maxFeaturedProjects
                      }
                      onChange={(event) =>
                        toggle(repository, event.target.checked)
                      }
                    />
                    <span>
                      <span className="resume-project-name">
                        {repository.name}
                      </span>
                      <span className="resume-repo-option-meta">
                        {repository.language && (
                          <span>{repository.language}</span>
                        )}
                        <span>{repository.stargazers_count} stars</span>
                        {repository.fork && <span>Fork</span>}
                        {repository.archived && <span>Archived</span>}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {matching.length === 0 && (
            <p className="resume-detail resume-section-note">
              No matching repositories.
            </p>
          )}
          {catalog.nextPage && (
            <button
              className="resume-quiet resume-load-repos"
              type="button"
              onClick={loadMore}
              disabled={loading}
            >
              {loading ? "Loading repositories…" : "Load more repositories"}
            </button>
          )}
          {error && (
            <p className="resume-form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div>
          <h3>Résumé order</h3>
          {draft.length === 0 && (
            <p className="resume-detail resume-section-note">
              Select at least one repository.
            </p>
          )}
          <ol className="resume-draft-list">
            {draft.map(({ repository, contribution }, index) => (
              <li key={repository.id}>
                <div className="resume-draft-title">
                  <span className="resume-project-name">{repository.name}</span>
                  <div>
                    <button
                      className="resume-quiet resume-move"
                      type="button"
                      aria-label={"Move " + repository.name + " up"}
                      aria-disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="resume-quiet resume-move"
                      type="button"
                      aria-label={"Move " + repository.name + " down"}
                      aria-disabled={index === draft.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <label
                  className="resume-detail"
                  htmlFor={"resume-contribution-" + repository.id}
                >
                  Your contribution <span>(optional)</span>
                </label>
                <textarea
                  id={"resume-contribution-" + repository.id}
                  aria-label={"Your contribution to " + repository.name}
                  maxLength={180}
                  rows={2}
                  value={contribution}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDraft((current) =>
                      current.map((project) =>
                        project.repository.id === repository.id
                          ? { ...project, contribution: value }
                          : project,
                      ),
                    );
                  }}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>

      <footer className="resume-editor-footer">
        <p className="resume-detail" role="status">
          {draft.length} of {maxFeaturedProjects} selected
        </p>
        <div className="resume-result-actions">
          <button className="resume-quiet" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="resume-primary"
            type="button"
            disabled={!draft.length}
            onClick={() => onSave(draft)}
          >
            Save projects
          </button>
        </div>
      </footer>
    </section>
  );
}
