import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { controlForKey } from "../features/home/qa-bar/controls";
import type { Control, Model } from "../features/home/qa-bar/game";
import { Handheld } from "../features/home/qa-bar/handheld";

const controls: readonly Control[] = ["up", "down", "left", "right", "a", "b", "select", "start"];

test("the advertised shortcuts work, native focused buttons activate with Space or Enter, and Tab stays free", () => {
  for (const [code, action] of Object.entries({
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    KeyX: "a", KeyZ: "b", Enter: "start", KeyS: "select", Escape: "b", Space: "a",
  } as const)) expect(controlForKey(code)).toBe(action);
  for (const control of controls) {
    expect(controlForKey("Enter", control)).toBe(control);
    expect(controlForKey("Space", control)).toBe(control);
    expect(controlForKey("ArrowLeft", control)).toBe("left");
    expect(controlForKey("Tab", control)).toBeUndefined();
  }
  expect(controlForKey("Unidentified")).toBeUndefined();
});

async function cabinet(model: Model, pressed: Control[]) {
  const html = renderToStaticMarkup(createElement(Handheld, {
    model, pressed, active: true, awaitingPlay: false, menuOpen: false,
    engage() {}, enterCase() {}, hold() {}, release() {}, clear() {}, children: "LCD",
  }));
  let label = "", instructionsId = "", instructions = "", rocker = "", currentButton = "";
  const buttons = new Map<string, { label: string; text: string; pressed: boolean; type: string | null }>();
  const rewritten = new HTMLRewriter()
    .on("[role=application]", { element(e) {
      expect(e.getAttribute("tabindex")).toBe("0");
      label = e.getAttribute("aria-label") ?? "";
      instructionsId = e.getAttribute("aria-describedby") ?? "";
    } })
    .on("p[id]", { element(e) { expect(e.getAttribute("id")).toBe(instructionsId); }, text(t) { instructions += t.text; } })
    .on("button[data-control]", {
      element(e) {
        currentButton = e.getAttribute("data-control")!;
        expect(buttons.has(currentButton)).toBe(false);
        buttons.set(currentButton, {
          label: e.getAttribute("aria-label") ?? "", text: "",
          pressed: e.hasAttribute("data-pressed"), type: e.getAttribute("type"),
        });
        e.onEndTag(() => { currentButton = ""; });
      },
      text(t) { if (currentButton) buttons.get(currentButton)!.text += t.text; },
    })
    .on("[data-rocking]", { element(e) { rocker = e.getAttribute("data-rocking")!; } })
    .transform(new Response(html));
  await rewritten.text();
  return { label, instructions, buttons, rocker };
}

for (const model of ["testboy", "pudboy-color"] as const) {
  test(`${model} exposes a named focus entry, keyboard help, and eight independently labelled physical controls`, async () => {
    const { label, instructions, buttons, rocker } = await cabinet(model, ["down", "a"]);
    expect(label.toLowerCase()).toBe(model.replace("-", " "));
    for (const key of [/arrow/i, /\bX\b/, /\bZ\b/, /Enter/, /\bS\b/]) expect(instructions).toMatch(key);
    expect([...buttons.keys()].sort()).toEqual([...controls].sort());
    for (const control of controls) {
      const button = buttons.get(control)!;
      expect(button.type).toBe("button");
      expect((button.label || button.text).trim().toLowerCase()).toBe(control);
      expect(button.pressed).toBe(control === "down" || control === "a");
    }
    expect(rocker).toBe("down");
  });
}
