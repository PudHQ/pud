"use client";

import { useEffect, useRef, useState } from "react";
import { display } from "@/app/fonts";
import { KeycapButton } from "@/components/keycap";
import { agentCheck, agentInstructions, agentTask, authoringGuide, checkCommand, leanVersion, npmPackage, quickstart } from "./cents-example";

const link = "rounded-sm font-semibold underline decoration-current/45 underline-offset-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-3";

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
        <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="start-title" className={`${display.className} text-4xl/none tracking-tight sm:text-5xl/none`}>Get started.</h2>
          <a href={npmPackage} target="_blank" rel="noopener" className={`${link} inline-flex min-h-11 items-center gap-2 font-mono text-sm`}>
            <span aria-hidden="true" className="bg-red-700 px-1.5 py-0.5 text-xs font-black text-white no-underline">npm</span>
            pud.dev ↗
          </a>
        </header>
        <div className="home-panel-gap grid min-w-0 gap-y-7 md:grid-cols-2">
          <article className="min-w-0">
            <h3 className={`${display.className} text-2xl/none tracking-tight`}>For humans</h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-stone-700">
              Install <a href="https://bun.com/docs/installation" className={link}>Bun</a> and <a href="https://lean-lang.org/install/" className={link}>Lean {leanVersion}</a>.
              {" "}Paste the setup into Bash or Zsh to create <code>pud-cents</code> and run the half-cent proof.
            </p>
            <div className="mt-4 rounded-lg border border-black bg-zinc-950 px-3.5 py-3.5 font-mono text-sm leading-relaxed text-stone-100 shadow-inner sm:px-4">
              <div><span aria-hidden="true" className="text-cyan">$ </span>bun add -d pud.dev</div>
              <div><span aria-hidden="true" className="text-cyan">$ </span>{checkCommand}</div>
              <div className="mt-1 text-teal-300">✓ 1 passed</div>
            </div>
            <div className="mt-4"><Copy text={quickstart} label="Copy terminal setup" primary /></div>
            <details className="group mt-1">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold decoration-stone-400 underline-offset-3 hover:underline focus-visible:outline-2">
                <span aria-hidden="true" className="font-mono group-open:rotate-90">▸</span> Inspect setup
              </summary>
              <pre className="overflow-x-auto rounded border border-stone-400 bg-white p-3 font-mono text-xs/5 whitespace-pre-wrap wrap-anywhere"><code>{quickstart}</code></pre>
            </details>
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
