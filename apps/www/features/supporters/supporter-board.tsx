"use client";

import { WebLink } from "@/components/web-link";
import { EntranceInk, MaterialEdge } from "@/features/home/entrance-mark";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { display } from "@/app/fonts";
import { PinnedPolaroid } from "./polaroid";
import { avatarUrl, numberLabel, parseRoster, repository, rosterPath, signupUrl, supporterPageSize, visibleSupporters } from "./roster";
import board from "./board.module.css";

const readmeUrl = `https://github.com/${repository}#supporters`;
const liveRosterUrl = `https://raw.githubusercontent.com/${repository}/main/${rosterPath}`;
const pageSize = supporterPageSize;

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

/** Conservative system-font advances for the server print. The hydrated card
 * measures its exact face once, so names stay complete even before JavaScript. */
function initialAdvance(handle: string) {
  let em = .2;
  for (const char of handle) {
    if (/[MWmw@_]/.test(char)) em += 1.05;
    else if (/[ilI1jtfr]/.test(char)) em += .48;
    else if (/[A-Z0-9]/.test(char)) em += .82;
    else em += .68;
  }
  return em;
}

export function SupporterBoard({ initialMembers }: { initialMembers: ReturnType<typeof visibleSupporters> }) {
  const section = useRef<HTMLElement>(null);
  const cards = useRef<HTMLOListElement>(null);
  const [feed, setFeed] = useState<Feed>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(pageSize);
  const firstNewMember = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    // Record each new handle's actual advance in the device's bold system face.
    // Container units then fit it at any width, without resize work or truncation.
    const names = cards.current?.querySelectorAll<HTMLElement>("[data-print-name]");
    if (!names?.length) return;
    const measurements: [HTMLElement, number][] = [];
    for (const name of names) {
      if (name.style.getPropertyValue("--name-advance")) continue;
      const size = Number.parseFloat(getComputedStyle(name).fontSize);
      if (size && name.offsetWidth) measurements.push([name, (name.offsetWidth + 1) / size]);
    }
    for (const [name, advance] of measurements) name.style.setProperty("--name-advance", String(advance));
  }, [feed, limit]);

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

  const members = feed.status === "ready" ? feed.members : initialMembers;

  return (
    <section id="supporters" ref={section} data-home-entrance aria-labelledby="supporters-title"
      className="home-case supporter-board rounded-2xl text-center text-ink">
      <div className={board.surface}>
        <header className={board.heading}>
          <h2 id="supporters-title" className={`${display.className} supporter-plaque relative inline-flex rounded-sm px-4 py-1.5 text-2xl leading-none tracking-tight sm:text-3xl`}>
            <MaterialEdge material="metal" />
            <span data-home-cue="imprint"><EntranceInk>Supporters</EntranceInk></span>
          </h2>
        </header>
        <div className={board.openSlot}>
          <PinnedPolaroid href={signupUrl} pinIndex={2} invitation
            aria-label="PUT YOUR NAME HERE! Say hi on GitHub to join the supporter roll.">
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
            <span className={`${board.caption} invitation-caption text-center text-xs/3.5 font-black text-balance`}>PUT YOUR NAME HERE!</span>
          </PinnedPolaroid>
        </div>
        <ol ref={cards} aria-label="Supporter cards" className={board.cards}>
          {members.slice(0, limit).map(({ id, login, number, href }, index) => (
            <li key={id} value={number} className={board.slot}>
              <PinnedPolaroid href={href} aria-label={`@${login}, supporter ${numberLabel(number)}`}
                pinIndex={index} ref={index === limit - pageSize ? firstNewMember : undefined}>
                <span aria-hidden="true" className={`${board.serial} font-mono font-semibold text-stone-600 tabular-nums`}>{numberLabel(number)}</span>
                <img src={avatarUrl(id, 320)} alt="" width="144" height="144" loading="lazy" decoding="async"
                  className="aspect-square w-full rounded-xs bg-paper object-cover" />
                <span className={board.caption}>
                  <span key={login} data-print-name style={{ "--name-estimate": initialAdvance(`@${login}`) } as CSSProperties}
                    className={`${board.name} font-bold group-hover:underline group-focus-visible:underline`}>@{login}</span>
                </span>
              </PinnedPolaroid>
              {login.length > 21 && <span aria-hidden="true" className={board.fullName}>@{login}</span>}
            </li>
          ))}
        </ol>
        {members.length > limit && <button type="button" className={`mt-3 text-sm ${textLink}`} onClick={() => setLimit(value => value + pageSize)}>
          Show more supporters ({members.length - limit} remaining)
        </button>}
        <div role="status" className="text-sm text-neutral-700">
          {feed.status === "loading" && <span className="sr-only">Loading supporters…</span>}
          {feed.status === "error" && <p className="mt-3">The latest roll couldn’t load.{" "}
            <button type="button" className={textLink} onClick={() => setAttempt(value => value + 1)}>Try again</button>{" · "}<WebLink href={readmeUrl} className={textLink}>View the roll</WebLink>
          </p>}
          {feed.status === "ready" && feed.snapshot && <p className="mt-3">Showing a saved copy.{" "}
            <WebLink href={readmeUrl} className={textLink}>View the latest roll</WebLink>
          </p>}
        </div>
        <noscript><p><WebLink href={readmeUrl} className={textLink}>View supporters in the README</WebLink></p></noscript>
      </div>
    </section>
  );
}
