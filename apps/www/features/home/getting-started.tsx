"use client";

import { useEffect, useRef, useState } from "react";
import { display } from "@/app/fonts";
import { KeycapButton, KeycapLink } from "@/components/keycap";
import { agentCheck, agentInstructions, agentTask, authoringGuide, leanVersion, npmPackage, quickstart, starterFiles } from "./cents-example";

const link = "rounded-sm font-semibold underline decoration-current/45 underline-offset-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-3";
const codePanel = "px-3.5 py-3 font-mono text-xs/5 whitespace-pre-wrap wrap-anywhere text-stone-100 sm:px-4 sm:text-sm/5";
const setupPreview = quickstart.split("\n").slice(0, 5).join("\n");

function Copy({ text, label, primary = false }: { text: string; label: string; primary?: boolean }) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  const manual = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (status === "copied") {
      const timer = window.setTimeout(() => setStatus("ready"), 2600);
      return () => window.clearTimeout(timer);
    }
    if (status === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return <div>
    <KeycapButton variant={primary ? "cyan" : "white"} onClick={copy}>
      <span aria-hidden="true" className="font-mono text-lg leading-none">{status === "copied" ? "✓" : "⧉"}</span>
      {status === "copied" ? "Copied" : label}
    </KeycapButton>
    <span role="status" className="sr-only">{status === "copied" ? `${label} copied to clipboard.` : ""}</span>
    {status === "manual" && <label className="mt-3 block text-sm">
      Use your device’s Copy command on the selected text.
      <textarea ref={manual} readOnly value={text} aria-label={label} onFocus={e => e.currentTarget.select()}
        className="mt-1 block h-26 w-full rounded border bg-white p-2 font-mono text-xs text-ink" />
    </label>}
  </div>;
}

export function GettingStarted() {
  return (
    <section id="get-started" aria-labelledby="start-title" className="home-case case-shell rounded-2xl">
      <div className="home-inner py-6 sm:py-8">
        <header className="mb-5 flex items-center justify-between gap-x-2">
          <h2 id="start-title" className={`${display.className} text-[clamp(1.95rem,6.2vw,3rem)] leading-none tracking-tight`}>Get started.</h2>
          <div className="npm-port relative isolate shrink-0">
            <KeycapLink href={npmPackage} target="_blank" rel="noopener" variant="npm" aria-label="pud.dev on npm"
              className="min-h-15 sm:min-h-17"
              face={{ className: "px-3 sm:px-4", contentClassName: "grid justify-items-start gap-0.5" }}>
              <span aria-hidden="true" className={`${display.className} text-2xl/[.9] font-black tracking-tighter sm:text-3xl/[.9]`}>NPM</span>
              <span aria-hidden="true" className="font-mono text-[.62rem] leading-none sm:text-xs">pud.dev ↗</span>
            </KeycapLink>
          </div>
        </header>
        <div className="home-panel-gap grid min-w-0 gap-y-7 md:grid-cols-2">
          <article className="min-w-0">
            <h3 className={`${display.className} text-2xl/none tracking-tight`}>For humans</h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-stone-700">
              Install <a href="https://bun.com/docs/installation" className={link}>Bun</a> and <a href="https://lean-lang.org/install/" className={link}>Lean {leanVersion}</a>.
              {" "}Paste the setup into Bash or Zsh to create <code>pud-cents</code> and run the half-cent proof.
            </p>
            <div className="mt-4 overflow-hidden rounded-lg border border-black bg-zinc-950 shadow-inner">
              <details className="group peer">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-b border-zinc-700 px-3.5 font-mono text-xs font-semibold text-cyan-200 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan sm:px-4">
                  <span aria-hidden="true" className="group-open:rotate-90">▸</span>
                  <span className="group-open:hidden">Inspect setup · {starterFiles.length} files</span>
                  <span className="hidden group-open:inline">Collapse setup</span>
                </summary>
                {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The open script scrolls independently with the keyboard. */}
                <section aria-label="Full terminal setup" tabIndex={0} className="max-h-80 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan">
                  <pre className={codePanel}><code>{quickstart}</code></pre>
                </section>
              </details>
              <pre aria-hidden="true" className={`${codePanel} peer-open:hidden`}><code>{setupPreview}</code></pre>
            </div>
            <div className="mt-4"><Copy text={quickstart} label="Copy terminal setup" primary /></div>
          </article>
          <article className="min-w-0">
            <h3 className={`${display.className} text-2xl/none tracking-tight`}>For agents</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-700">Give your coding agent a function to prove.</p>
            <div className="mt-4 rounded-lg border border-stone-400 bg-stone-50 p-3.5 text-sm leading-relaxed text-stone-800 shadow-xs sm:px-4">
              <p>{agentTask}</p>
              <p className="mt-2">Follow <a href={authoringGuide} className={link}>the Pud authoring guide</a>. {agentCheck}</p>
            </div>
            <div className="mt-4"><Copy text={agentInstructions} label="Copy agent instructions" /></div>
          </article>
        </div>
      </div>
    </section>
  );
}
