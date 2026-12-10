import { expect, test } from "bun:test";
import { hatchClipboard, type HatchFeedback } from "../features/home/agent-hatch-copy";

function fixture() {
  const seen: HatchFeedback[] = [];
  let nods = 0;
  return { seen, get nods() { return nods; }, copy: hatchClipboard(event => seen.push(event), () => { nods++; }) };
}
const prompt = "First paragraph.\n\nSecond paragraph with an exact URL.";

test("one press opens the hatch and starts copying the whole prompt in the same input event", async () => {
  const f = fixture();
  const writes: string[] = [];
  const result = f.copy.copy(prompt, text => { writes.push(text); return Promise.resolve(); });
  expect(writes).toEqual([prompt]); expect(f.seen).toEqual([{ attempt: 1, kind: "pending" }]);
  expect(f.nods).toBe(0);
  await result;
  expect(f.seen.at(-1)).toEqual({ attempt: 1, kind: "copied" });
  expect(f.nods).toBe(1);
});

test("unsupported or denied writes offer manual selection and never announce success", async () => {
  const f = fixture();
  await f.copy.copy(prompt, () => { throw new TypeError("Clipboard unavailable"); });
  await f.copy.copy(prompt, () => Promise.reject(new Error("Denied")));
  expect(f.seen.map(s => s.kind)).toEqual(["pending", "manual", "pending", "manual"]);
  expect(f.nods).toBe(0);
});

test("a late denial cannot overwrite the most recent successful copy", async () => {
  const f = fixture();
  let rejectFirst!: () => void;
  const first = f.copy.copy(prompt, () => new Promise<void>((_, reject) => { rejectFirst = () => reject(new Error("late denial")); }));
  await f.copy.copy(prompt, () => Promise.resolve());
  rejectFirst(); await first;
  expect(f.seen).toEqual([{ attempt: 1, kind: "pending" }, { attempt: 2, kind: "pending" }, { attempt: 2, kind: "copied" }]);
  expect(f.nods).toBe(1);
});

test("two successful presses each get one nod even when the first clipboard reply arrives late", async () => {
  const f = fixture();
  let grantFirst!: () => void;
  const first = f.copy.copy(prompt, () => new Promise<void>(resolve => { grantFirst = resolve; }));
  await f.copy.copy(prompt, () => Promise.resolve());
  expect(f.nods).toBe(1);
  grantFirst(); await first;
  expect(f.nods).toBe(2);
  expect(f.seen.at(-1)).toEqual({ attempt: 2, kind: "copied" });
});

test("unmounting invalidates an outstanding clipboard permission request", async () => {
  const f = fixture();
  let grant!: () => void;
  const result = f.copy.copy(prompt, () => new Promise<void>(resolve => { grant = resolve; }));
  f.copy.dispose(); grant(); await result;
  expect(f.seen.map(s => s.kind)).toEqual(["pending"]);
  expect(f.nods).toBe(0);
});
