export type HatchFeedback = { attempt: number; kind: "idle" | "pending" | "copied" | "manual" };

/** Every successful write gets a nod. Only the latest result owns the toast or selection. */
export function hatchClipboard(publish: (feedback: HatchFeedback) => void, confirmed?: () => void) {
  let latest = 0, visit = 0;
  return {
    async copy(prompt: string, write: (text: string) => Promise<void>) {
      const attempt = ++latest, activeVisit = visit;
      publish({ attempt, kind: "pending" });
      let kind: "copied" | "manual" = "copied";
      try { await write(prompt); }
      catch { kind = "manual"; }
      if (visit !== activeVisit) return;
      if (kind === "copied") confirmed?.();
      if (attempt === latest) publish({ attempt, kind });
    },
    dispose() { visit++; },
  };
}
