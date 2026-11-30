// A strip turns over once. Its free end lands first, and the remaining curl
// rolls along the real field, exposing its ink at the native font size.
const ribs = 8;
const samples = 36;

function ease(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function layer(parent: HTMLElement, css: string) {
  const element = document.createElement("span");
  element.style.cssText = css;
  parent.appendChild(element);
  return element;
}

export function flyPaper(slip: HTMLElement, input: HTMLInputElement, onFinish: () => void): () => void {
  const sheet = slip.closest<HTMLElement>("#waitlist");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!sheet || reduced.matches || !slip.animate || !slip.offsetWidth || !input.offsetWidth) {
    onFinish();
    return () => {};
  }

  const bounds = sheet.getBoundingClientRect();
  const slot = slip.getBoundingClientRect();
  const field = input.getBoundingClientRect();
  const stock = getComputedStyle(slip);
  const label = getComputedStyle(input);
  const ox = bounds.left + sheet.clientLeft;
  const oy = bounds.top + sheet.clientTop;
  const length = slot.height;
  const breadth = slot.width;
  const startX = slot.left + breadth / 2 - ox;
  const startY = slot.top + length / 2 - oy;
  const fieldLeft = field.left - ox;
  const fieldY = field.top + field.height / 2 - oy;
  const dx = fieldLeft + length / 2 - startX;
  const dy = fieldY - startY;
  const hand = dx < 0 ? -1 : 1;
  const duration = Math.min(930, 720 + 0.24 * Math.hypot(dx, dy));
  const timing: KeyframeAnimationOptions = { duration, fill: "both" };

  const stage = layer(sheet, "position:absolute;inset:0;z-index:8;pointer-events:none;overflow-x:clip;overflow-y:visible;");
  stage.setAttribute("aria-hidden", "true");
  stage.dataset.paperFlight = "";
  // The shadow is projected onto the flyer. It stays on that plane while the
  // strip travels toward the viewer and its two faces turn past the light.
  const shadow = layer(stage, `position:absolute;left:0;top:0;width:${length}px;height:${breadth}px;background:var(--notice-shadow);border-radius:12%;`);
  const plane = layer(stage, "position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;");

  const front = slip.cloneNode(true) as HTMLElement;
  Object.assign(front.style, {
    inset: "auto", left: `${length}px`, top: "0", width: `${breadth}px`, height: `${length}px`,
    visibility: "visible", transition: "none", transform: "rotate(90deg)", transformOrigin: "0 0", color: stock.color,
  });
  // Retain a brush or pull that was still bending the free tip at release.
  for (const name of ["--notice-sway", "--notice-lift", "--notice-rest-sway", "--notice-rest-lift"]) front.style.setProperty(name, stock.getPropertyValue(name));

  const back = document.createElement("span");
  Object.assign(back.style, {
    position: "absolute", top: "0", width: `${length}px`, height: `${breadth}px`,
    background: label.background, borderBottom: label.borderBottom, boxSizing: "border-box",
  });

  const unit = length / ribs;
  const faces = Array.from({ length: ribs }, (_, i) => {
    // Subpixel overlap only at the interior cuts suppresses raster seams.
    const tileWidth = unit + (i === ribs - 1 ? 0 : 0.6);
    const rib = layer(plane, `position:absolute;left:0;top:${-breadth / 2}px;width:${tileWidth}px;height:${breadth}px;transform-origin:0 50%;transform-style:preserve-3d;`);
    for (const [side, material] of [front, back].entries()) {
      // Leave room on the printed side for the tip's lateral displacement.
      const bleed = side === 0 ? 12 : 0;
      const face = layer(rib, `position:absolute;inset:${-bleed}px 0;overflow:hidden;backface-visibility:hidden;transform:rotateX(${side * 180}deg);`);
      const surface = layer(face, `position:absolute;left:${-i * unit}px;top:${bleed}px;width:${length}px;height:${breadth}px;`);
      surface.appendChild(material.cloneNode(true));
    }
    return { rib, frames: [] as Keyframe[], lighting: [] as Keyframe[] };
  });

  const pose: Keyframe[] = [];
  const shade: Keyframe[] = [];
  const expose: Keyframe[] = [];
  const contact: Keyframe[] = [];
  for (let step = 0; step <= samples; step++) {
    const t = step / samples;
    const approach = ease(t, 0.075, 0.71);
    const height = Math.sin(Math.PI * ease(t, 0.01, 0.72));
    const peel = Math.sin(Math.PI * ease(t, 0, 0.23));
    const unroll = ease(t, 0.68, 1);
    const width = length + (field.width - length) * unroll;
    const thickness = breadth + (field.height - breadth) * ease(t, 0.48, 0.74);
    const yaw = -90 + 90 * ease(t, 0.06, 0.71) + hand * 4 * peel;
    const flip = 180 * ease(t, 0.09, 0.69);
    const cx = startX + dx * approach + (width - length) / 2 + hand * 11 * height;
    const cy = startY + dy * approach - Math.min(65, 20 + 0.26 * Math.abs(dy)) * height + 7 * peel;
    pose.push({ transform: `translate(${cx}px,${cy}px) perspective(610px) translateZ(${102 * height}px) rotateZ(${yaw}deg) rotateX(${flip}deg)` });
    shade.push({
      transform: `translate(${cx - length / 2 + 8 * height}px,${cy - breadth / 2 + 2 + 23 * height}px) rotate(${yaw}deg) scale(${width / length},${thickness / breadth * (1 - 0.46 * height)})`,
      filter: `blur(${1 + 7 * height}px)`, opacity: (0.61 - 0.27 * height) * (1 - unroll),
    });

    // The edge already in contact is stationary. The peak of the remaining
    // bend moves toward the trailing end, then relaxes in a narrow final curl.
    const laid = field.width * unroll;
    const bend = (u: number) => {
      const arch = Math.sin(u * Math.PI) * height * (24 + 5 * Math.sin(u * Math.PI * 2));
      const loose = width - laid;
      const free = loose > 0 ? Math.max(0, (u * width - laid) / loose) : 0;
      const curl = Math.sin(free * Math.PI * 0.83) * Math.min(26, loose * 0.28) * ease(t, 0.41, 0.67);
      // On the reverse side, negative local Z is toward the viewer.
      return arch * (0.32 + 0.68 * Math.cos(flip * Math.PI / 180)) - curl;
    };
    for (const [i, face] of faces.entries()) {
      const z = bend(i / ribs);
      const slope = (bend((i + 1) / ribs) - z) / (width / ribs);
      const pitch = Math.atan(slope);
      const scale = width / length / Math.cos(pitch);
      face.frames.push({ transform: `translate3d(${(i / ribs - 0.5) * width}px,0,${z}px) rotateY(${-pitch}rad) scale(${scale},${thickness / breadth})` });
      // This low-amplitude side light expresses curvature across the print.
      const angle = flip * Math.PI / 180;
      const light = Math.sin(angle) * 0.12 + Math.sin(pitch) * Math.cos(angle) * 0.15;
      face.lighting.push({ filter: `brightness(${1 - light})` });
    }
    // Hand ink and caret back to the actual input as the paper touches it,
    // avoiding a text clone that would stretch while the stock unfolds.
    // Include the focus ring in the wipe, so docking cannot flash an outline.
    expose.push({ opacity: unroll > 0 ? 1 : 0, clipPath: `inset(-5px calc(${100 * (1 - unroll)}% - ${5 * unroll}px) -5px -5px)` });
    const cutoff = t < 0.64 ? 0 : fieldLeft * ease(t, 0.64, 0.69) + laid;
    contact.push({ clipPath: `inset(-120px -30px -120px ${cutoff}px)` });
  }

  const flight = plane.animate(pose, timing);
  shadow.animate(shade, timing);
  stage.animate(contact, timing);
  const ink = input.animate(expose, timing);
  for (const { rib, frames, lighting } of faces) {
    rib.animate(frames, timing);
    // Shade each printed face separately to preserve the rib's 3D backface.
    for (const face of rib.children) face.animate(lighting, timing);
  }

  const events = new AbortController();
  function finish() {
    if (events.signal.aborted) return;
    events.abort();
    ink.cancel();
    for (const animation of stage.getAnimations({ subtree: true })) animation.cancel();
    stage.remove();
    onFinish();
  }
  flight.onfinish = finish;
  // Phone keyboard popups can resize the viewport without moving the field.
  window.addEventListener("resize", () => {
    const here = input.getBoundingClientRect();
    const base = sheet.getBoundingClientRect();
    if (here.width !== field.width || here.height !== field.height ||
      Math.abs((here.left - base.left) - (field.left - bounds.left)) > 1 ||
      Math.abs((here.top - base.top) - (field.top - bounds.top)) > 1) finish();
  }, { signal: events.signal });
  input.addEventListener("input", finish, { signal: events.signal });
  input.addEventListener("blur", finish, { signal: events.signal });
  reduced.addEventListener("change", finish, { signal: events.signal });
  return finish;
}
