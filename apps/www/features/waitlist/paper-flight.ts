// Smooth acceleration at both ends of a phase, including where the paper settles.
function ease(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function flyPaper(slip: HTMLElement, input: HTMLInputElement, onFinish: () => void): () => void {
  const sheet = slip.closest<HTMLElement>("#waitlist");
  const tab = slip.parentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!sheet || !tab || reduced.matches || !slip.animate || !slip.offsetWidth || !input.offsetWidth) {
    onFinish();
    return () => {};
  }

  const stock = getComputedStyle(slip);
  const slot = tab.getBoundingClientRect();
  const bounds = sheet.getBoundingClientRect();
  const field = input.getBoundingClientRect();
  const w = Number.parseFloat(stock.width);
  const h = Number.parseFloat(stock.height);
  const cx = slot.left + slip.offsetLeft + w / 2;
  const cy = slot.top + slip.offsetTop + h / 2;
  const dx = field.left + field.width / 2 - cx;
  const dy = field.top + field.height / 2 - cy;
  const direction = dx < 0 ? -1 : 1;
  const duration = Math.min(870, 640 + Math.hypot(dx, dy) * 0.23);

  const stage = document.createElement("span");
  stage.setAttribute("aria-hidden", "true");
  stage.dataset.paperFlight = "";
  stage.style.cssText = "position:absolute;inset:0;z-index:8;pointer-events:none;overflow-x:clip;overflow-y:visible;";
  const carrier = document.createElement("span");
  // The long axis is horizontal in the paper's own coordinates. A quarter turn
  // at the perforation makes the first frame coincide with the original strip.
  Object.assign(carrier.style, {
    position: "absolute", left: `${cx - bounds.left - sheet.clientLeft - h / 2}px`, top: `${cy - bounds.top - sheet.clientTop - w / 2}px`,
    width: `${h}px`, height: `${w}px`,
  });
  const paper = document.createElement("span");
  paper.style.cssText = "position:absolute;inset:0;transform-style:preserve-3d;";
  const front = document.createElement("span");
  front.style.cssText = "position:absolute;left:50%;top:50%;translate:-50% -50%;transform:rotate(90deg);backface-visibility:hidden;";
  front.style.width = `${w}px`;
  front.style.height = `${h}px`;
  const print = slip.cloneNode(true) as HTMLElement;
  const releasePose = stock.transform;
  Object.assign(print.style, { inset: "0", width: "100%", height: "100%", visibility: "visible", transition: "none", transform: releasePose });
  front.appendChild(print);

  // Print the field on the reverse. Its final border, ink and paper come directly
  // from the live control, so the handoff also works with autofill and theming.
  const back = document.createElement("span");
  const style = getComputedStyle(input);
  const prompt = document.createElement("span");
  prompt.textContent = input.value || input.placeholder;
  Object.assign(back.style, {
    position: "absolute", left: "50%", top: "50%", translate: "-50% -50%",
    width: `${field.width}px`, height: `${field.height}px`, boxSizing: "border-box",
    display: "flex", alignItems: "center", overflow: "hidden", whiteSpace: "pre",
    transform: `rotateX(180deg) scale(${h / field.width}, ${w / field.height})`,
    backfaceVisibility: "hidden", background: style.background,
    border: style.border, borderBottom: style.borderBottom, borderRadius: style.borderRadius,
    padding: style.padding, fontFamily: style.fontFamily, fontSize: style.fontSize,
    fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, boxShadow: style.boxShadow,
    color: input.value ? style.color : getComputedStyle(input, "::placeholder").color,
  });
  back.appendChild(prompt);
  paper.appendChild(front);
  paper.appendChild(back);
  carrier.appendChild(paper);
  stage.appendChild(carrier);
  sheet.appendChild(stage);

  const travel: Keyframe[] = [];
  const turn: Keyframe[] = [];
  const arc = Math.min(74, 32 + Math.abs(dy) * 0.23);
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const along = ease(t, 0.075, 1);
    const airtime = Math.max(0, (t - 0.1) / 0.9);
    const lift = Math.sin(Math.PI * airtime) ** 2;
    const peel = Math.sin(Math.PI * Math.min(1, t / 0.27)) ** 2;
    const dock = ease(t, 0.47, 0.96);
    const x = dx * along + direction * Math.min(16, w * 0.23) * lift;
    const y = dy * along - arc * lift + 8 * peel;
    const roll = -90 + 90 * ease(t, 0.08, 0.97) + direction * 5 * peel;
    const flip = direction * (180 * ease(t, 0.07, 0.93) - 10 * peel);
    const scaleX = 1 + (field.width / h - 1) * dock;
    const scaleY = 1 + (field.height / w - 1) * dock;
    travel.push({ transform: `translate(${x}px, ${y}px)` });
    turn.push({ transform: `perspective(560px) translateZ(${122 * lift}px) rotateZ(${roll}deg) rotateX(${flip}deg) scale(${scaleX}, ${scaleY})` });
  }
  const timing: KeyframeAnimationOptions = { duration, fill: "both" };
  const flight = carrier.animate(travel, timing);
  paper.animate(turn, timing);
  carrier.animate([
    { filter: "drop-shadow(0.4px 1.6px 0.85px var(--notice-shadow))" },
    { filter: "drop-shadow(4px 16px 9px rgb(59 35 8 / 20%))", offset: 0.48 },
    { filter: "drop-shadow(0 0 0 transparent)" },
  ], timing);
  print.animate([{ transform: releasePose }, { transform: "none" }], { duration: duration * 0.27, fill: "both" });
  front.animate([{ filter: "brightness(1)" }, { filter: "brightness(.86)", offset: 0.35 }, { filter: "brightness(1)" }], timing);
  prompt.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.65 }, { opacity: 1, offset: 0.92 }, { opacity: 1 }], timing);

  const events = new AbortController();
  function finish() {
    if (events.signal.aborted) return;
    events.abort();
    for (const animation of stage.getAnimations({ subtree: true })) animation.cancel();
    stage.remove();
    onFinish();
  }
  flight.onfinish = finish;
  // A phone keyboard may resize only the visual viewport while the sheet and
  // field stay perfectly registered. Interrupt only if their geometry changes.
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
