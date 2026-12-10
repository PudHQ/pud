"use client";

import { useEffect, useRef, useState } from "react";
import { KeycapButton } from "@/components/keycap";
import { agentInstructions } from "./cents-example";
import { hatchClipboard, type HatchFeedback } from "./agent-hatch-copy";
import styles from "./agent-hatch.module.css";

const still = "(prefers-reduced-motion: reduce), (forced-colors: active)";

export function AgentHatch() {
  const [feedback, setFeedback] = useState<HatchFeedback>({ kind: "idle", attempt: 0 });
  const key = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const portrait = useRef<HTMLImageElement>(null);
  const nod = useRef<Animation | null>(null);
  const openedAt = useRef(0);
  const open = feedback.attempt > 0;

  const [clipboard] = useState(() => hatchClipboard(setFeedback, () => {
    const actor = portrait.current;
    if (!actor?.animate || window.matchMedia(still).matches) return;
    // A repeated confirmation can arrive mid-nod. Pick up from the current pose.
    const from = nod.current ? window.getComputedStyle(actor).transform : "none";
    nod.current?.cancel();
    const motion = actor.animate([
      { transform: from }, { offset: .47, transform: "translateY(-3px)" }, { transform: "translateY(0)" },
    ], {
      id: "pud-agent-copy-nod", duration: 390, easing: "cubic-bezier(.35,0,.25,1)",
      delay: Math.max(0, 185 - (performance.now() - openedAt.current)), fill: "backwards",
    });
    nod.current = motion;
    motion.onfinish = () => { if (nod.current === motion) nod.current = null; };
  }));

  useEffect(() => {
    const preference = window.matchMedia(still);
    const stop = () => { if (preference.matches) { nod.current?.cancel(); nod.current = null; } };
    preference.addEventListener("change", stop);
    return () => { preference.removeEventListener("change", stop); nod.current?.cancel(); clipboard.dispose(); };
  }, [clipboard]);
  useEffect(() => {
    if (feedback.kind === "manual") {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    } else if (feedback.kind === "copied") {
      const timer = window.setTimeout(() => {
        setFeedback(last => last === feedback ? { ...last, kind: "idle" } : last);
      }, 3800);
      return () => window.clearTimeout(timer);
    }
  }, [feedback]);

  return <div id="agent-hatch" data-hatch-open={open} className={styles.hatch}>
    <div className={styles.frame}>
      <div className={styles.guide}>
        <div id="agent-hatch-room" aria-hidden={!open} className={styles.chamber}>
          <img ref={portrait} data-hatch-agent="" src="/rory-letter/agent-in-shadow.webp" width="360" height="358" loading="lazy" decoding="async"
            draggable={false} alt="Pud watches from the shadows in a black suit and sunglasses." className={styles.agent} />
        </div>
        <span data-hatch-door="" aria-hidden="true" className={styles.door}><i /></span>
        {feedback.kind === "manual" && <label className={styles.manual}>
          <span>Copy the selected instructions.</span>
          <textarea ref={field} data-hatch-manual="" aria-label="Agent instructions to copy" readOnly value={agentInstructions}
            spellCheck={false} onKeyDown={event => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              setFeedback(last => ({ ...last, kind: "idle" }));
              key.current?.focus({ preventScroll: true });
            }} />
        </label>}
      </div>
    </div>
    <KeycapButton ref={key} variant="yellow" data-hatch-key="" className={styles.key}
      aria-expanded={open} aria-controls="agent-hatch-room"
      aria-label={open ? "Too Lazy? Copy agent instructions again" : "Too Lazy? Open the hatch and copy agent instructions"}
      title="Copy agent instructions" onClick={() => {
        if (!openedAt.current) openedAt.current = performance.now();
        void clipboard.copy(agentInstructions, text => navigator.clipboard.writeText(text));
      }}>
      Too Lazy?
    </KeycapButton>
    <div role="status" aria-live="polite" aria-atomic="true" data-hatch-status="" className={styles.status}>
      {feedback.kind === "copied" && <span key={feedback.attempt}><i aria-hidden="true">✓</i> Agent instructions copied</span>}
    </div>
    <noscript><label className={styles.fallback}>Copy these instructions for your coding agent.
      <textarea aria-label="Agent instructions to copy" readOnly defaultValue={agentInstructions} spellCheck={false} />
    </label></noscript>
  </div>;
}
