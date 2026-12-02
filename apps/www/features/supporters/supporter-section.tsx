"use client";

import { useEffect, useRef, useState } from "react";
import { display } from "@/app/fonts";
import { createPaperCurl } from "./paper-curl";
import { PinnedPolaroid } from "./polaroid";
import { avatarUrl, numberLabel, parseRoster, repository, rosterPath, signupUrl, visibleSupporters } from "./roster";

const readmeUrl = `https://github.com/${repository}#supporters`;
const liveRosterUrl = `https://raw.githubusercontent.com/${repository}/main/${rosterPath}`;
const pageSize = 24;

type Feed = { status: "idle" | "loading" | "error" } | { status: "ready"; members: ReturnType<typeof visibleSupporters>; snapshot: boolean };

async function fetchRoster(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]) });
  if (!response.ok) throw new Error(`Supporter feed returned HTTP ${response.status}.`);
  return visibleSupporters(parseRoster(await response.text()));
}

async function loadFeed(signal: AbortSignal): Promise<Feed> {
  if (!import.meta.env.DEV) {
    try {
      return { status: "ready", members: await fetchRoster(liveRosterUrl, signal), snapshot: false };
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  return { status: "ready", members: await fetchRoster("/supporters.json", signal), snapshot: !import.meta.env.DEV };
}

const textLink = "inline-flex min-h-11 items-center rounded-sm font-semibold underline decoration-current/40 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2";
const cardSlot = "w-32 max-w-full small-phone:w-30 sm:w-36";

export function SupporterSection() {
  const section = useRef<HTMLElement>(null);
  const [feed, setFeed] = useState<Feed>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(pageSize);
  const [curl] = useState(createPaperCurl);
  const firstNewMember = useRef<HTMLAnchorElement>(null);

  useEffect(() => () => curl.dispose(), [curl]);

  useEffect(() => {
    if (limit > pageSize) firstNewMember.current?.focus();
  }, [limit]);

  useEffect(() => {
    const controller = new AbortController();
    function load() {
      setFeed({ status: "loading" });
      loadFeed(controller.signal).then(result => {
        if (!controller.signal.aborted) setFeed(result);
      }).catch(() => {
        if (!controller.signal.aborted) setFeed({ status: "error" });
      });
    }
    if (attempt > 0 || !window.IntersectionObserver) {
      load();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "160px" });
    if (section.current) observer.observe(section.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [attempt]);

  const members = feed.status === "ready" ? feed.members : [];

  return (
    <section id="supporters" ref={section} aria-labelledby="supporters-title"
      className="home-case supporter-board rounded-2xl py-10 text-center text-ink sm:py-12">
      <div className="home-inner">
        <h2 id="supporters-title" className={`${display.className} supporter-plaque inline-flex rounded-sm px-4 py-1.5 text-2xl leading-none tracking-tight sm:text-3xl`}>Supporters</h2>
        <ol aria-label="Supporter cards" className="mx-auto mt-9 flex max-w-5xl flex-wrap items-start justify-center gap-x-4 gap-y-8 sm:gap-x-6">
          {members.slice(0, limit).map(({ id, login, number, href }, index) => (
            <li key={id} value={number} className={cardSlot}>
              <PinnedPolaroid href={href} pinIndex={index} curl={curl} ref={index === limit - pageSize ? firstNewMember : undefined}>
                <img src={avatarUrl(id, 320)} alt="" width="144" height="144" loading="lazy" decoding="async"
                  className="aspect-square w-full rounded-xs bg-paper object-cover" />
                <span className="flex flex-wrap items-baseline justify-between gap-x-1 px-1 pt-2 pb-1">
                  <span className="text-sm font-bold wrap-anywhere group-hover:underline group-focus-visible:underline">@{login}</span>
                  <span className="font-mono text-xs text-neutral-600 tabular-nums">{numberLabel(number)}</span>
                </span>
              </PinnedPolaroid>
            </li>
          ))}
          <li className={cardSlot}>
            <PinnedPolaroid href={signupUrl} pinIndex={members.length} curl={curl} invitation
              aria-label="Your name here. Say hi on GitHub to join the supporter roll.">
              <span className="invitation-foil relative isolate flex aspect-square flex-col items-center justify-end overflow-hidden rounded-xs pb-2">
                <span aria-hidden="true" className="foil-portrait pointer-events-none absolute inset-x-[16%] top-[8%] h-[67%] select-none">
                  <span className="foil-question absolute top-[24%] left-1/2 z-2 -translate-x-1/2 -rotate-3 rounded-sm bg-rose-950 px-1.5 pb-0.5 font-pixel text-2xl/none font-bold text-stone-50 sm:text-3xl/none">???</span>
                </span>
                <span aria-hidden="true" className="foil-glints pointer-events-none absolute inset-0">
                  <i /><i /><i /><i />
                </span>
                <span className="relative z-3 rounded-xs bg-rose-950/95 px-1.5 py-0.5 text-xs leading-tight font-semibold text-white decoration-current/60 underline-offset-2 group-hover:underline group-focus-visible:underline">
                  Say hi on GitHub <span aria-hidden="true">↗</span>
                </span>
              </span>
              <span className="invitation-caption flex items-baseline gap-1.5 px-1 pt-2 pb-1 text-sm font-bold after:min-w-2 after:grow after:border-b after:border-dotted after:border-current/50">Your name here</span>
            </PinnedPolaroid>
          </li>
        </ol>
        {members.length > limit && <button type="button" className={`mt-3 text-sm ${textLink}`} onClick={() => setLimit(value => value + pageSize)}>
          Show more supporters ({members.length - limit} remaining)
        </button>}
        <div role="status" className="text-sm text-neutral-700">
          {feed.status === "loading" && <span className="sr-only">Loading supporters…</span>}
          {feed.status === "error" && <p className="mt-3">The supporters couldn’t load.{" "}
            <button type="button" className={textLink} onClick={() => setAttempt(value => value + 1)}>Try again</button>
          </p>}
          {feed.status === "ready" && feed.snapshot && <p className="mt-3">Showing a saved copy.{" "}
            <a href={readmeUrl} className={textLink}>View the latest roll</a>
          </p>}
        </div>
        <noscript><p><a href={readmeUrl} className={textLink}>View supporters in the README</a></p></noscript>
      </div>
    </section>
  );
}
