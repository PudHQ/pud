import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TearOffTabs } from "../features/waitlist/waitlist-flyer";
import { WaitlistPencil } from "../features/waitlist/pencil";
import {
  nibOnPaper, pencilEyes, pencilNib, pencilTip, penTiming, pickUpPen, pickupDuration, pupilOffset, raisedPen,
  redrawPen, redrawDuration, restingPen, wristTransform, type PencilPose,
} from "../features/waitlist/pencil-motion";

function transformedNib(pose: PencilPose) {
  const [tx, ty, deg, cx, cy] = wristTransform(pose).match(/[-+.\de]+/g)!.map(Number).filter(Number.isFinite);
  const a = deg * Math.PI / 180, dx = pencilNib.x - cx, dy = pencilNib.y - cy;
  return { x: tx + cx + Math.cos(a) * dx - Math.sin(a) * dy, y: ty + cy + Math.sin(a) * dx + Math.cos(a) * dy };
}

test("the original nib leaves before the paper resets, including an interrupted stroke", () => {
  for (const start of [restingPen, redrawPen(penTiming.land / 2), redrawPen(360)]) {
    expect(pickUpPen(start, 0)).toEqual(start);
    let prev = start;
    for (let t = 1; t <= pickupDuration; t++) {
      const pose = pickUpPen(start, t), nib = transformedNib(pose);
      expect(pose.ink).toBeLessThanOrEqual(prev.ink);
      if (pose.ink < prev.ink || pose.along < prev.along) {
        expect(nibOnPaper(pose.along).y - nib.y).toBeCloseTo(29);
      }
      prev = pose;
    }
    expect(prev).toEqual(raisedPen);
  }
});

test("ink waits for touchdown and stays under the graphite all the way to the original pixel", () => {
  expect(redrawPen(0)).toEqual(raisedPen);
  expect(redrawPen(penTiming.land)).toEqual({ height: 0, along: 0, ink: 0 });
  let prev = 0;
  for (let t = 0; t <= redrawDuration; t++) {
    const pose = redrawPen(t);
    if (t <= penTiming.land + penTiming.contact) expect(pose.ink).toBe(0);
    if (pose.ink > prev) {
      expect(pose.height).toBe(0);
      const here = transformedNib(pose), printed = nibOnPaper(pose.ink);
      expect(here.x).toBeCloseTo(printed.x, 7);
      expect(here.y).toBeCloseTo(printed.y, 7);
    }
    prev = pose.ink;
  }
  expect(redrawPen(redrawDuration)).toEqual(restingPen);
  expect(transformedNib(restingPen)).toEqual(pencilNib);
});

test("each printed pupil sights the transformed lead and remains inside its own lens", () => {
  const poses: PencilPose[] = [restingPen, raisedPen];
  for (let t = 0; t <= pickupDuration; t += 8) poses.push(pickUpPen(restingPen, t));
  for (let t = 0; t <= redrawDuration; t += 8) poses.push(redrawPen(t));
  for (const [i, eye] of pencilEyes.entries()) {
    let lo = Infinity, hi = -Infinity;
    for (const pose of poses) {
      const lead = transformedNib(pose), delta = pupilOffset(eye, pencilTip(pose));
      const x = eye.printedX + delta.x - eye.x, y = eye.printedY + delta.y - eye.y;
      const tx = lead.x - eye.x, ty = lead.y - eye.y;
      expect(x * ty - y * tx).toBeCloseTo(0, 8);
      expect(x * tx + y * ty).toBeGreaterThan(0);
      expect(Math.hypot(x, y) + eye.rx).toBeLessThan([25.8, 24.1][i]);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    expect(hi - lo).toBeGreaterThan(1.8);
    const contact = redrawPen(penTiming.land);
    expect(pupilOffset(eye, pencilTip(contact))).toEqual(pupilOffset(eye, pencilTip(redrawPen(penTiming.land + penTiming.contact))));
    expect(pupilOffset(eye, pencilTip(restingPen))).toEqual(pupilOffset(eye, pencilTip(redrawPen(redrawDuration))));
  }
});

test("the static drawing already looks at the resting tip before animation or hydration", () => {
  const markup = renderToStaticMarkup(createElement(WaitlistPencil, { field: { current: null } }));
  for (const [i, eye] of pencilEyes.entries()) {
    const { x, y } = pupilOffset(eye, pencilTip(restingPen));
    expect(markup).toContain(`-pupil-${i}"`);
    expect(markup).toContain(`transform="translate(${x} ${y})"`);
  }
  expect(markup.match(/pud-pencil\.webp/g)).toHaveLength(1);
});

test("numbered tear-offs keep their printed labels inside the stock used for the flight", () => {
  const markup = renderToStaticMarkup(createElement(TearOffTabs));
  const printed = [...markup.matchAll(/class="notice-stock"><span class="notice-contact"><strong>SIGN ME UP<\/strong><span[^>]*>#(\d+)<\/span>/g)];
  expect(printed.map(match => Number(match[1]))).toEqual(Array.from({ length: 24 }, (_, i) => i + 1).filter(n => n !== 5));
  expect(markup).not.toContain("pud.dev");
  expect(markup).toContain('href="#alpha-entry"');
});
