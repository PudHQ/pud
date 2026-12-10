// Coordinates in the original 410 × 288 artwork. The last millimetres of
// the field's top rule are traced twice, like a pen finishing an outline.
export const pencilNib = { x: 286, y: 228 };
const wrist = { x: 249, y: 187 };
const strokeLength = 19;
export const pencilMark = `M${pencilNib.x - strokeLength} ${pencilNib.y + .65}q9.5 -1.35 19 -.65`;
export const pickupEvent = "pud:paper-pickup";
export const dockEvent = "pud:paper-docked";

export type PencilPose = { height: number; along: number; ink: number };
export const restingPen: PencilPose = { height: 0, along: 1, ink: 1 };
export const raisedPen: PencilPose = { height: 1, along: 0, ink: 0 };
export const penTiming = { lift: 160, return: 150, land: 140, contact: 55, write: 340 };
export const pickupDuration = penTiming.lift + penTiming.return;
export const redrawDuration = penTiming.land + penTiming.contact + penTiming.write;

function eased(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function pickUpPen(from: PencilPose, ms: number): PencilPose {
  const lift = eased(ms / penTiming.lift);
  const reset = eased((ms - penTiming.lift) / penTiming.return);
  return { height: mix(from.height, 1, lift), along: mix(from.along, 0, reset), ink: mix(from.ink, 0, reset) };
}

export function redrawPen(ms: number): PencilPose {
  const along = eased((ms - penTiming.land - penTiming.contact) / penTiming.write);
  return { height: 1 - eased(ms / penTiming.land), along, ink: along };
}

export function nibOnPaper(t: number) {
  // The quadratic Bézier drawn by pencilMark, sampled at its actual nib.
  return { x: pencilNib.x - strokeLength * (1 - t), y: pencilNib.y + .65 * (1 - t) ** 2 - 1.4 * (1 - t) * t };
}

export function pencilTip(pose: PencilPose) {
  const point = nibOnPaper(pose.along);
  return { x: point.x + 6 * pose.height, y: point.y - 29 * pose.height };
}

// Measured in the original illustration's 410 × 288 viewBox. The apertures
// enclose the actual pupils and their tiny highlights, clear of the frames.
// The repair translations borrow unmarked paper from inside the same lens.
export const pencilEyes = [
  { x: 130.5, y: 132.35, travel: 14.35, printedX: 139.6, printedY: 119.1, rx: 11.22, ry: 8.63, repairX: 11, repairY: -20 },
  { x: 205.15, y: 111.55, travel: 12.65, printedX: 210.5, printedY: 97.73, rx: 11.05, ry: 8.4, repairX: 8, repairY: -18 },
] as const;

export function pupilOffset(eye: typeof pencilEyes[number], tip: { x: number; y: number }) {
  const dx = tip.x - eye.x, dy = tip.y - eye.y;
  const scale = eye.travel / Math.max(1, Math.hypot(dx, dy));
  return { x: eye.x + dx * scale - eye.printedX, y: eye.y + dy * scale - eye.printedY };
}

export function wristTransform(pose: PencilPose) {
  const tip = pencilTip(pose);
  const angle = -.19 * pose.height;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const x = pencilNib.x - wrist.x, y = pencilNib.y - wrist.y;
  // Register the transformed graphite tip to the drawing, independent of
  // wrist angle. Lift follows a shallow arc above that same point.
  const tx = tip.x - (wrist.x + cos * x - sin * y);
  const ty = tip.y - (wrist.y + sin * x + cos * y);
  return `translate(${tx} ${ty}) rotate(${angle * 180 / Math.PI} ${wrist.x} ${wrist.y})`;
}
