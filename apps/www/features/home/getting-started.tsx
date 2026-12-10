"use client";

import { WebLink } from "@/components/web-link";
import { useRef, useState } from "react";
import { display } from "@/app/fonts";
import { KeycapButton } from "@/components/keycap";
import { NpmKey } from "@/components/npm-key";
import { agentCheck, agentInstructions, agentTask, authoringGuide, checkCommand, leanVersion, proofFile, quickstart, starterFiles } from "./cents-example";
import { Copy } from "./copy-text";
import styles from "./quickstart.module.css";

const link = "rounded-sm font-semibold underline decoration-current/45 underline-offset-3 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-3";
const codePanel = "px-3.5 py-3 font-mono text-xs/5 whitespace-pre-wrap wrap-anywhere text-stone-100 sm:px-4 sm:text-sm/5";
const steps = [
  { name: "Install", artifact: "package.json", copy: "npm install -D pud.dev", label: "Copy install command" },
  { name: "Write", artifact: proofFile.name, copy: proofFile.source, label: "Copy proof" },
  { name: "Check", artifact: "Lean", copy: checkCommand, label: "Copy check command" },
] as const;

export function GettingStarted() {
  const [agent, setAgent] = useState(false);
  const [step, setStep] = useState<(typeof steps)[number]["name"]>("Install");
  const selected = steps.find(item => item.name === step) ?? steps[0];
  const checkStep = useRef<HTMLButtonElement>(null);

  return (
    <section id="get-started" aria-labelledby="start-title" className="home-case case-shell rounded-2xl">
      <div className="home-inner py-6 sm:py-8">
        <header className="mb-5 flex items-center justify-between gap-2 sm:mb-7">
          <h1 id="start-title" className={`${display.className} text-[clamp(2.15rem,6vw,4rem)] leading-[.91] tracking-tight`}>Your first proof.</h1>
          <div className="npm-port relative isolate shrink-0">
            <NpmKey className="aspect-[2.18] w-[clamp(6.25rem,12vw,9rem)]" />
          </div>
        </header>
        <div className={styles.deck}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <fieldset aria-label="Setup mode" className="flex min-w-0 flex-wrap gap-1.5 sm:gap-2">
              <KeycapButton aria-pressed={!agent} variant={agent ? "white" : "cyan"} onClick={() => setAgent(false)}>Terminal</KeycapButton>
              <KeycapButton aria-pressed={agent} variant={agent ? "cyan" : "white"} onClick={() => setAgent(true)}>Coding agent</KeycapButton>
            </fieldset>
            <p className="px-1 font-mono text-xs text-stone-700">
              Requires <WebLink href="https://bun.com/docs/installation" className={link}>Bun</WebLink> + <WebLink href="https://lean-lang.org/install/" className={link}>Lean {leanVersion}</WebLink>
            </p>
          </div>
          {agent ? <div id="agent-setup" className={`${styles.terminal} mt-3`}>
            <div className={styles.bar}><span>Coding agent prompt</span><span className="text-cyan-200">pud.dev</span></div>
            <div className="max-w-3xl space-y-2 px-3.5 py-4 text-sm leading-relaxed text-stone-100 sm:px-5">
              <p>{agentTask}</p>
              <p>Follow <WebLink href={authoringGuide} className={`${link} text-cyan-200`}>the Pud authoring guide</WebLink>. {agentCheck}</p>
            </div>
            <div className={styles.actions}><Copy text={agentInstructions} label="Copy agent instructions" primary /></div>
          </div> : <div id="terminal-setup" className={`${styles.workflow} mt-3`}>
            <fieldset aria-label="Proof walkthrough" className={styles.steps}>
              {steps.map((item, index) => <button key={item.name} type="button" aria-pressed={item.name === step}
                ref={item.name === "Check" ? checkStep : undefined} className={styles.step} onClick={() => setStep(item.name)}>
                <span className={styles.stepNumber} aria-hidden="true">0{index + 1}</span>
                <span className={`${display.className} text-base leading-none sm:text-lg`}>{item.name}</span>
                <span className="hidden font-mono text-[.68rem] text-stone-700 sm:block">{item.artifact}</span>
              </button>)}
            </fieldset>
            <div className={styles.terminal}>
              <div className={styles.bar}>
                <span>{selected.name === "Write" ? proofFile.name : "Terminal"}</span>
                <span className="text-cyan-200">{selected.name === "Check" ? "Lean" : "pud.dev"}</span>
              </div>
              <div key={step} className={styles.output} data-step={step}>
                <div>
                  <pre className={codePanel}><code>{step !== "Write" && <span aria-hidden="true" className="text-cyan-200">$ </span>}{selected.copy.trimEnd()}</code></pre>
                  {step === "Install" && <p className="px-3.5 pb-3 text-sm text-stone-300 sm:px-5">Add Pud to an existing project, or copy the working example below.</p>}
                </div>
                {step === "Install" && <button type="button" onClick={() => {
                  setStep("Check");
                  checkStep.current?.focus();
                }} className={styles.receipt} aria-label="See the recorded Lean result">
                  <span>Example result</span>
                  <strong className={`${display.className} text-2xl leading-none tracking-tight`}><span aria-hidden="true">✓ </span>Proved</strong>
                  <code>{proofFile.name} <span aria-hidden="true">→</span></code>
                </button>}
                {step === "Check" && <p className={styles.result}><span aria-hidden="true">✓</span> Proved <span className="text-emerald-100/70">· Recorded Lean result</span></p>}
              </div>
              <div className={styles.actions}>
                <Copy key={step} text={selected.copy} label={selected.label} />
                <Copy text={quickstart} label="Copy working example" primary />
              </div>
              <details className="border-t border-white/15">
                <summary className="min-h-11 cursor-pointer px-3.5 py-3 font-mono text-xs text-cyan-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 sm:px-5">
                  Inspect full Bash/Zsh setup · {starterFiles.length} files
                </summary>
                {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The setup script scrolls independently. */}
                <section aria-label="Full terminal setup" tabIndex={0} className="max-h-80 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan">
                  <pre className={codePanel}><code>{quickstart}</code></pre>
                </section>
              </details>
            </div>
          </div>}
        </div>
      </div>
    </section>
  );
}
