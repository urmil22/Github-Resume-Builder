"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Image from "next/image";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  AtSign,
  CodeXml,
  LoaderCircle,
} from "lucide-react";
import ResumeBox from "./ResumeBox";
import { validHandle } from "./club-data";
import { fetchPublicResume } from "./github-resume";
import { createExampleResume, type ResumeData } from "./resume-data";
import "./Resume.css";

type LookupError = {
  message: string;
  invalidUsername?: boolean;
};

function describeLookupError(error: unknown): LookupError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 404) {
      return {
        message:
          "We couldn’t find that GitHub account. Check the username and try again.",
        invalidUsername: true,
      };
    }
    if (
      status === 429 ||
      (status === 403 &&
        error.response?.headers["x-ratelimit-remaining"] === "0")
    ) {
      return {
        message: "GitHub’s rate limit was reached. Please try again later.",
      };
    }
  }

  return { message: "We couldn’t load the GitHub profile. Please try again." };
}

export default function Resume() {
  const [username, setUsername] = useState("");
  const [result, setResult] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LookupError | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusInput = useRef(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (result) {
      titleRef.current?.focus();
    } else if (focusInput.current) {
      focusInput.current = false;
      inputRef.current?.focus();
    }
  }, [result]);

  const loadResume = useCallback(async (handle: string) => {
    if (request.current) return;
    if (!validHandle(handle)) {
      setError({
        message: "Enter a valid GitHub username.",
        invalidUsername: true,
      });
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    setLoading(true);

    try {
      const resume = await fetchPublicResume(handle, controller.signal);
      if (controller.signal.aborted) return;
      const url = new URL(window.location.href);
      url.searchParams.set("user", resume.profile.login);
      window.history.replaceState(window.history.state, "", url);
      setResult(resume);
    } catch (cause) {
      if (!controller.signal.aborted) setError(describeLookupError(cause));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
      controller.abort();
    }
  }, []);

  useEffect(() => {
    const handle = new URLSearchParams(window.location.search)
      .get("user")
      ?.trim();
    if (handle) {
      setUsername(handle);
      void loadResume(handle);
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [loadResume]);

  function generateResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const handle = username.trim().replace(/^@/, "").trim();
    if (!handle) {
      setError({
        message: "Enter a GitHub username to continue.",
        invalidUsername: true,
      });
      inputRef.current?.focus();
      return;
    }
    void loadResume(handle);
  }

  function startOver() {
    const url = new URL(window.location.href);
    if (url.searchParams.has("user")) {
      url.searchParams.delete("user");
      window.history.replaceState(window.history.state, "", url);
    }
    focusInput.current = true;
    setResult(null);
  }

  return (
    <div className="resume-app">
      <header className="resume-masthead">
        <div className="resume-shell resume-masthead-inner">
          <span className="resume-wordmark">
            <span className="resume-mark">
              <CodeXml size={17} aria-hidden="true" />
            </span>
            GitHub Resume Builder
          </span>
          {result && (
            <button className="resume-quiet" type="button" onClick={startOver}>
              <ArrowLeft size={16} aria-hidden="true" /> Switch profile
            </button>
          )}
        </div>
      </header>

      <main className="resume-shell">
        {result ? (
          <ResumeBox result={result} titleRef={titleRef} />
        ) : (
          <section
            className="resume-landing"
            aria-labelledby="resume-landing-title"
          >
            <div className="resume-intro">
              <h1 id="resume-landing-title">
                Your code.
                <br />
                <em>Your vibe.</em>
              </h1>
              <p>
                Find your developer type, collect badges and compare your GitHub
                adventures with a friend.
              </p>

              <form className="resume-lookup" onSubmit={generateResume}>
                <label htmlFor="github-username">GitHub username</label>
                <div className="resume-form-row">
                  <div className="resume-input-wrap">
                    <AtSign size={17} aria-hidden="true" />
                    <input
                      id="github-username"
                      ref={inputRef}
                      name="username"
                      placeholder="e.g. alexmorgan"
                      autoCapitalize="none"
                      autoComplete="off"
                      spellCheck={false}
                      value={username}
                      readOnly={loading}
                      aria-invalid={error?.invalidUsername || undefined}
                      aria-describedby={
                        error ? "resume-lookup-error" : undefined
                      }
                      onChange={(event) => {
                        setUsername(event.target.value);
                        setError(null);
                      }}
                    />
                  </div>
                  <button
                    className="resume-primary"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        Loading…{" "}
                        <LoaderCircle
                          className="resume-spinner"
                          size={17}
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        Find my vibe <ArrowRight size={17} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
                <p
                  className="resume-form-error"
                  id="resume-lookup-error"
                  role="alert"
                >
                  {error?.message}
                </p>
              </form>
              <p className="resume-sr-only" role="status">
                {loading ? "Loading profile" : ""}
              </p>
              <button
                className="resume-quiet resume-example-button"
                type="button"
                disabled={loading}
                onClick={() => {
                  setError(null);
                  setResult(createExampleResume());
                }}
              >
                View an example <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="resume-poster">
              <Image
                src="/club-bot.svg"
                alt="A waving robot"
                width={420}
                height={350}
                unoptimized
                priority
              />
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
