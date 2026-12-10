import { expect, test } from "bun:test";
import { installEmailCopy } from "./email";

// Drive the same delegated handler the React and Astro surfaces install.
// The browser integration also verifies native keyboard activation.
class El extends EventTarget {
  children: El[] = []; isConnected = false; hidden = false; value = ""; selected = false; focused = false; textContent = "";
  attributes = new Map<string,string>(); dataset: Record<string,string> = {};
  constructor(readonly name: string) { super(); }
  setAttribute(n: string, v: string) { this.attributes.set(n, v); }
  appendChild(c: El) { this.children.push(c); c.isConnected = true; }
  remove() { this.isConnected = false; }
  closest() { return this.dataset.copyEmail ? this : null; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
}
function fixture(denied = false) {
  const writes: string[] = [];
  const win = Object.assign(new EventTarget(), {
    AbortController, Element: El,
    navigator: { clipboard: { async writeText(address: string) {
      if (denied) throw Error("denied"); writes.push(address);
    } } }, setTimeout: () => 1, clearTimeout: () => {},
  });
  const doc = Object.assign(new EventTarget(), { defaultView: win, body: new El("body"), createElement: (name: string) => new El(name) });
  const dispose = installEmailCopy(doc as unknown as Document);
  const button = new El("button"); button.dataset.copyEmail = "hello+proof@pud.dev"; button.isConnected = true;
  const click = new Event("click"); Object.defineProperty(click, "target", { get: () => button });
  const go = async () => { doc.dispatchEvent(click); await Promise.resolve(); };
  const panel = doc.body.children[0], [status, manual] = panel.children, [input, close] = manual.children;
  return { go, button, writes, panel, status, manual, input, close, dispose };
}

test("a confirmed clipboard write shows the exact address in a pre-mounted polite live region", async () => {
  const f = fixture();
  expect(f.status.attributes.get("role")).toBe("status");
  expect(f.status.attributes.get("aria-live")).toBe("polite");
  expect(f.status.textContent).toBe("");
  await f.go();
  expect(f.writes).toEqual(["hello+proof@pud.dev"]);
  expect(f.status.textContent).toBe("hello+proof@pud.dev copied");
  expect(f.manual.hidden).toBe(true); f.dispose();
});
test("a denied write shows a selectable actual address and closing the fallback restores focus", async () => {
  const f = fixture(true); await f.go();
  expect(f.status.textContent).not.toContain("copied");
  expect(f.manual.hidden).toBe(false);
  expect(f.input.value).toBe("hello+proof@pud.dev");
  expect(f.input.selected && f.input.focused).toBe(true);
  f.close.dispatchEvent(new Event("click"));
  expect(f.button.focused && f.manual.hidden).toBe(true); f.dispose();
});
