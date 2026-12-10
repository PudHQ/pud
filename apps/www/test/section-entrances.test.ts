import { expect, test } from "bun:test";
import { observeEntrances } from "../features/home/observe-entrances";

type Job = { id: string; keys: Keyframe[]; delay: number; duration: number; cancelled: boolean; cancel(): void; onfinish: (() => void) | null };
type Record = { target: Leaf; isIntersecting: boolean };

// Only the DOM interfaces consumed by this observer are needed. No renderer,
// clocks, animation timers or browser globals leak into neighboring tests.
class Leaf extends EventTarget {
  ownerDocument!: { createElement: () => Leaf };
  style = { opacity: "", translate: "" };
  dataset: { homeCue?: string; homeEdge?: string; homeGlaze?: string } = {};
  children: Leaf[] = [];
  selectors = new Map<string, Leaf[]>();
  group?: Leaf;
  ink = false;
  top = 1400;
  jobs: Job[] = [];
  get childNodes() { return this.children; }
  getBoundingClientRect() { return { top: this.top, bottom: this.top + 30 }; }
  closest() { return this.group ?? this; }
  contains(leaf: Leaf | null) { return !!leaf && (this === leaf || leaf.group === this); }
  querySelectorAll(key: string) { return this.selectors.get(key) ?? []; }
  querySelector(key: string) { return this.querySelectorAll(key)[0] ?? null; }
  hasAttribute(key: string) { return key === "data-home-ink" && this.ink; }
  setAttribute() { /* Decorative copy is inert. */ }
  appendChild(n: Leaf) { this.children.push(n); }
  remove() { /* The real DOM detaches the transient mask node. */ }
  animate(keys: Keyframe[], timing: KeyframeAnimationOptions) {
    const job: Job = { id: timing.id!, keys, delay: Number(timing.delay ?? 0), duration: Number(timing.duration), cancelled: false,
      cancel() { this.cancelled = true; }, onfinish: null };
    this.jobs.push(job); return job;
  }
}

function setup({ visible = false, reduced = false, focused = false, existing = false } = {}) {
  const root = new Leaf(), group = new Leaf(), title = new Leaf(), ink = new Leaf(), edge = new Leaf();
  root.selectors.set("[data-home-entrance]", [group]);
  group.selectors.set("[data-home-cue]", [title]); group.selectors.set("[data-home-edge]", [edge]);
  title.selectors.set("[data-home-ink]", [ink]); title.group = ink.group = edge.group = group;
  title.dataset.homeCue = existing ? "existing" : "title"; ink.ink = true; edge.dataset.homeEdge = "paper";
  if (visible) title.top = 45;

  class Observer {
    static all: Observer[] = [];
    observed = new Set<Leaf>();
    constructor(readonly receive: (r: Record[]) => void, readonly options: IntersectionObserverInit) { Observer.all.push(this); }
    observe(n: Leaf) { this.observed.add(n); }
    unobserve(n: Leaf) { this.observed.delete(n); }
    disconnect() { this.observed.clear(); }
    visit(n: Leaf, visible: boolean) {
      if (this.observed.has(n)) this.receive([{ target: n, isIntersecting: visible }]);
    }
  }
  const media = Object.assign(new EventTarget(), { matches: reduced });
  const window = Object.assign(new EventTarget(), { Element: Leaf, IntersectionObserver: Observer, AbortController, matchMedia: () => media });
  const page = Object.assign(new EventTarget(), {
    activeElement: focused ? title : null, target: null as Leaf | null, hidden: false,
    defaultView: window, documentElement: { clientHeight: 800 }, querySelector() { return this.target; }, createElement: () => new Leaf(),
  });
  root.ownerDocument = title.ownerDocument = ink.ownerDocument = page;
  const cleanup = observeEntrances(root as unknown as HTMLElement)!;
  const [headings, leaves] = Observer.all;
  const enter = () => headings.visit(title, true);
  const leave = () => { headings.visit(title, false); leaves.visit(group, false); };
  return { ink, edge, title, media, window, page, headings, leaves, cleanup, enter, leave };
}

test("the real edge catches first at the heading's 40px threshold, followed by 15px of monotonic ink travel", () => {
  const f = setup();
  expect(f.headings.options.rootMargin).toBe("0px 0px -40px 0px");
  expect(f.ink.style.translate).toBe("0 15px");
  f.enter();
  expect(f.edge.jobs[0].delay).toBe(0);
  expect(f.ink.jobs[0].delay).toBe(90);
  expect(f.ink.jobs[0].keys.map(k => k.translate)).toEqual(["0 15px", "0 .8px", "0 0"]);
  expect(f.ink.children[0].jobs[0].id).toBe("pud-ink-glint");
  expect(f.ink.style.translate).toBe("");
  // Passing the title again inside the same tall case does nothing.
  f.headings.visit(f.title, false); f.enter(); expect(f.edge.jobs).toHaveLength(1);
  f.leave(); f.enter();
  expect(f.ink.jobs).toHaveLength(1);
  expect(f.edge.jobs).toHaveLength(2);
  expect(f.edge.jobs[1].duration).toBeLessThan(f.edge.jobs[0].duration);
  expect(Number(f.edge.jobs[1].keys[1].opacity)).toBeLessThan(Number(f.edge.jobs[0].keys[1].opacity));
  f.cleanup();
});

test("visible and existing hero type start settled; returning only lights the housing", () => {
  for (const existing of [false, true]) {
    const f = setup({ visible: true, existing }); f.enter();
    expect(f.ink.jobs).toHaveLength(0); expect(f.edge.jobs).toHaveLength(0);
    f.leave(); f.enter(); expect(f.edge.jobs).toHaveLength(1); expect(f.ink.jobs).toHaveLength(0);
    f.cleanup();
  }
});

test("reduced motion, a focused control, a hash jump and cleanup leave real print intact", () => {
  for (const choice of [{ reduced: true }, { focused: true }]) {
    const f = setup(choice); f.enter();
    expect(f.ink.style.opacity).toBe(""); expect(f.edge.jobs).toHaveLength(0); expect(f.ink.jobs).toHaveLength(0);
    f.cleanup();
  }
  const f = setup(); f.enter();
  f.page.target = f.title; f.window.dispatchEvent(new Event("hashchange"));
  expect(f.ink.jobs[0].cancelled).toBe(true); expect(f.edge.jobs[0].cancelled).toBe(true);
  f.cleanup(); expect(f.headings.observed.size + f.leaves.observed.size).toBe(0);
});
