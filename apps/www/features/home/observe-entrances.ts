import { catchEdge, liftInk } from "./entrance-light";

const selector = "[data-home-entrance]";
type Print = { target: HTMLElement; ink: HTMLElement; kind: string; read: boolean; opacity: string; translate: string };
type Section = { element: HTMLElement; prints: Print[]; edges: HTMLElement[]; title: Print; seen: boolean; away: boolean };
type Job = { section: Section; stop: () => void };

// Observe the lettering, not an entire tall case. The second observer only
// rearms an edge after the whole case has left the viewport, with hysteresis.
export function observeEntrances(root: HTMLElement) {
  const document = root.ownerDocument;
  const window = document.defaultView;
  if (!window?.IntersectionObserver || !window.Element.prototype.animate) return;
  const { Element, IntersectionObserver, AbortController } = window;
  const material = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const events = new AbortController();
  const options = { signal: events.signal };
  const groups = new Map<Element, Section>();
  const parts = new Map<Element, [Section, Print]>();
  const jobs = new Set<Job>();

  for (const element of root.querySelectorAll<HTMLElement>(selector)) {
    function own(query: string) {
      return Array.from(element.querySelectorAll<HTMLElement>(query)).filter(child => child.closest(selector) === element);
    }
    const prints = own("[data-home-cue]").map(target => {
      const ink = target.querySelector<HTMLElement>("[data-home-ink]") ?? target;
      return { target, ink, kind: target.dataset.homeCue ?? "", read: false, opacity: ink.style.opacity, translate: ink.style.translate };
    });
    const title = prints.find(p => p.kind === "title" || p.kind === "imprint" || p.kind === "existing");
    if (!title) continue;
    const section = { element, prints, edges: own("[data-home-edge]"), title, seen: title.kind === "existing", away: false };
    groups.set(element, section);
    for (const print of prints) parts.set(print.target, [section, print]);
  }

  function stage(p: Print, waiting: boolean) {
    if (p.kind === "existing") return;
    p.ink.style.translate = waiting ? `0 ${p.kind === "title" ? 15 : 12}px` : p.translate;
    p.ink.style.opacity = waiting ? ".74" : p.opacity;
  }
  function settle(section: Section) {
    section.seen = true; section.away = false;
    for (const print of section.prints) { print.read = true; stage(print, false); }
    for (const job of jobs) if (job.section === section) job.stop();
  }
  function playIn(section: Section) {
    return (el: HTMLElement, keys: Keyframe[], timing: KeyframeAnimationOptions, finished?: () => void) => {
      const animation = el.animate(keys, timing);
      const done = () => { jobs.delete(job); finished?.(); };
      const job: Job = { section, stop() {
        animation.onfinish = animation.oncancel = null;
        animation.cancel(); done();
      } };
      jobs.add(job);
      animation.onfinish = animation.oncancel = done;
    };
  }
  const entry = new IntersectionObserver(records => {
    for (const record of records) {
      const pair = parts.get(record.target);
      if (!pair || !record.isIntersecting) continue;
      const [section, print] = pair;
      if (document.hidden || material.matches || section.element.contains(document.activeElement)) {
        settle(section); continue;
      }
      const play = playIn(section);
      if (print === section.title && (!section.seen || section.away)) {
        for (const edge of section.edges) catchEdge(edge, section.seen, play);
        section.seen = true; section.away = false;
      }
      if (print.read) continue;
      print.read = true;
      stage(print, false);
      if (print.kind !== "existing") liftInk(print.ink, print.kind, print === section.title ? 90 : 142, play);
      if (print !== section.title) entry.unobserve(print.target);
    }
  }, { rootMargin: "0px 0px -40px 0px", threshold: 0 });
  const departures = new IntersectionObserver(records => {
    for (const record of records) {
      const group = groups.get(record.target);
      if (group?.seen && !record.isIntersecting) group.away = true;
    }
  }, { rootMargin: "32px 0px", threshold: 0 });

  function destination(target: EventTarget | null) {
    const group = target instanceof Element ? target.closest(selector) : null;
    const section = group && groups.get(group);
    if (section) settle(section);
  }
  function suspend() {
    for (const job of jobs) job.stop();
    for (const [, print] of parts.values()) if (!print.read) stage(print, false);
  }
  function refresh() {
    suspend();
    const target = document.querySelector(":target");
    const height = document.documentElement.clientHeight;
    // Read before writing, including when returning from the back/forward cache.
    const visible = Array.from(parts.values(), ([s, p]) => [s, p, p.target.getBoundingClientRect()] as const);
    for (const [s, p, r] of visible) {
      if (s.element.contains(target) || s.element.contains(document.activeElement)) { settle(s); continue; }
      if (r.top < height && r.bottom > 0) {
        p.read = true;
        if (p === s.title) { s.seen = true; s.away = false; }
      } else if (!p.read) stage(p, !material.matches && !document.hidden);
    }
  }

  refresh();
  for (const section of groups.values()) {
    departures.observe(section.element);
    for (const print of section.prints) if (print === section.title || !print.read) entry.observe(print.target);
  }
  root.addEventListener("focusin", e => destination(e.target), options);
  window.addEventListener("hashchange", () => destination(document.querySelector(":target")), options);
  window.addEventListener("pageshow", e => { if (e.persisted) refresh(); }, options);
  window.addEventListener("pagehide", suspend, options);
  material.addEventListener("change", refresh, options);
  document.addEventListener("visibilitychange", () => document.hidden ? suspend() : refresh(), options);
  return () => { entry.disconnect(); departures.disconnect(); events.abort(); suspend(); };
}
