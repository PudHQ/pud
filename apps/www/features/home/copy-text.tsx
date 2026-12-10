"use client";

import { useEffect, useRef, useState } from "react";
import { KeycapButton } from "@/components/keycap";

export function Copy({ text, label, primary = false, onManual, appearance = "keycap" }: {
  text: string; label: string; primary?: boolean; onManual?: () => void; appearance?: "keycap" | "stamp";
}) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  const manual = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (status === "copied") {
      const timer = window.setTimeout(() => setStatus("ready"), 2600);
      return () => window.clearTimeout(timer);
    }
    if (status === "manual") {
      manual.current?.focus({ preventScroll: true });
      manual.current?.select();
    }
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      if (onManual) {
        setStatus("ready");
        onManual();
      } else {
        setStatus("manual");
      }
    }
  }

  return <div>
    {appearance === "stamp" ? <button type="button" onClick={copy} aria-label={status === "copied" ? "Copied" : label}>
      <span>{status === "copied" ? "✓ Copied" : "⧉ Copy"}</span>
    </button> : <KeycapButton variant={primary ? "cyan" : "white"} onClick={copy}>
      <span aria-hidden="true" className="font-mono text-lg leading-none">{status === "copied" ? "✓" : "⧉"}</span>
      {status === "copied" ? "Copied" : label}
    </KeycapButton>}
    <span role="status" className="sr-only">{status === "copied" ? "Copied to clipboard." : ""}</span>
    {status === "manual" && <label className="mt-3 block text-sm">
      Use your device’s Copy command on the selected text.
      <textarea ref={manual} readOnly value={text} aria-label={label} onFocus={e => e.currentTarget.select()}
        className="mt-1 block h-26 w-full rounded border bg-white p-2 font-mono text-xs text-ink" />
    </label>}
  </div>;
}
