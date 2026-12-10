type Play = (el: HTMLElement, keys: Keyframe[], options: KeyframeAnimationOptions, finished?: () => void) => void;

export function catchEdge(edge: HTMLElement, returning: boolean, play: Play) {
  const glass = edge.dataset.homeEdge === "glass";
  const paper = edge.dataset.homeEdge === "paper";
  const at = (n: number) => glass ? `50% ${n}%` : paper ? `${n}% 0%, ${n}% 100%` : `${n}% 50%`;
  const peak = returning ? .46 : .93;
  play(edge, [
    { backgroundPosition: at(100), opacity: 0 },
    { backgroundPosition: at(83), opacity: peak, offset: .17 },
    { backgroundPosition: at(29), opacity: peak * .78, offset: .7 },
    { backgroundPosition: at(0), opacity: 0 },
  ], { id: `pud-edge-${edge.dataset.homeEdge}`, duration: returning ? 360 : 530, easing: "cubic-bezier(.23,.55,.32,.98)" });
}

export function liftInk(el: HTMLElement, kind: string, delay: number, play: Play) {
  const travel = kind === "title" ? 15 : 12;
  play(el, [
    { translate: `0 ${travel}px`, opacity: .74, easing: "cubic-bezier(.16,.76,.28,1)" },
    { translate: "0 .8px", opacity: 1, offset: .77, easing: "cubic-bezier(.33,.56,.43,.98)" },
    { translate: "0 0", opacity: 1 },
  ], { id: `pud-print-${kind}`, delay, duration: kind === "detail" ? 495 : 570, fill: "backwards" });

  if (!el.hasAttribute("data-home-ink")) return;
  // Duplicate typography only for the lifetime of the specular reflection.
  // The live glyphs retain their layout, selection and semantic reading order.
  const sheen = el.ownerDocument.createElement("span");
  sheen.setAttribute("aria-hidden", "true");
  sheen.dataset.homeGlaze = "";
  sheen.inert = true;
  for (const node of el.childNodes) sheen.appendChild(node.cloneNode(true));
  el.appendChild(sheen);
  play(sheen, [
    { maskPosition: "100% 50%", opacity: 0 },
    { maskPosition: "79% 50%", opacity: .22, offset: .24 },
    { maskPosition: "25% 50%", opacity: .18, offset: .72 },
    { maskPosition: "0% 50%", opacity: 0 },
  ], { id: "pud-ink-glint", delay: delay + 36, duration: 525, easing: "cubic-bezier(.24,.57,.36,1)" }, () => sheen.remove());
}
