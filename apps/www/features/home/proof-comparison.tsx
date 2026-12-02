"use client";

import { useState, type CSSProperties } from "react";
import { display } from "@/app/fonts";
import { KeycapButton } from "@/components/keycap";
import { toCents } from "../../../../packages/pud/.examples/cents";
import { proofSource } from "./cents-example";
import styles from "./proof-instrument.module.css";

const cases = [
  [-2.50, -250], [-1, -100], [0, 0], [0.01, 1], [0.05, 5], [0.10, 10], [0.25, 25], [0.50, 50],
  [0.75, 75], [1, 100], [1.25, 125], [1.50, 150], [1.99, 199], [2.25, 225], [5, 500], [12.50, 1250],
] as const;

const witness = 0.125;
const buggyToCents = (amount: number) => Math.floor(amount * 100);

export function ProofComparison() {
  const [buggy, setBuggy] = useState(false);
  const convert = buggy ? buggyToCents : toCents;
  const results = cases.map(([amount, expected]) => convert(amount) === expected);
  const passed = results.filter(Boolean).length;

  return (
    <figure id="proof-comparison" aria-labelledby="proof-display-title"
      className={`${styles.stage} relative isolate min-w-0 scroll-mt-nav-height`}>
      <figcaption id="proof-display-title" className="sr-only">Compare unit tests with a Lean proof</figcaption>
      <div className={styles.case}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 px-1 pb-1 font-mono text-[.68rem] font-semibold text-stone-300 sm:px-2 sm:text-xs">
          <code className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_7px_var(--color-amber-400)]" />
            toCents(amount)
          </code>
          <a href={proofSource} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-sm text-cyan-200 underline decoration-current/40 underline-offset-3 hover:text-white focus-visible:outline-2">
            Proof source ↗
          </a>
        </div>
        <div className={`${styles.glass} relative isolate overflow-hidden rounded-lg`}>
          <table className="w-full table-fixed">
            <thead>
              <tr className="text-left font-mono text-[clamp(.68rem,2.8vw,.82rem)] font-bold">
                <th scope="col" className="border-b border-amber-200/20 bg-amber-300/10 px-2.5 py-2 text-amber-200 sm:px-4">Unit tests</th>
                <th scope="col" className="border-b border-l border-cyan-300/20 bg-cyan-300/10 px-2.5 py-2 text-cyan-200 sm:px-4">Lean proof</th>
              </tr>
            </thead>
            <tbody>
              <tr className="align-top text-left">
                <td className="px-2.5 pt-2 pb-3 text-amber-100 sm:px-4 sm:pt-3">
                  <p className="flex items-baseline gap-1.5 sm:gap-2">
                    <b className={`${display.className} ${styles.digit}`}>{cases.length}</b>
                    <span className="font-mono text-xs">cases</span>
                  </p>
                  <div aria-hidden="true" className={`${styles.cells} mt-2`} key={`tests-${buggy}`}>
                    {results.map((pass, index) =>
                      <span key={cases[index][0]} data-pass={pass} style={{ "--test-index": index } as CSSProperties} />)}
                  </div>
                  <p className="mt-2 text-xs text-amber-100/85 sm:text-sm">{passed}/{cases.length} pass</p>
                </td>
                <td className="border-l border-cyan-300/20 px-2.5 pt-2 pb-3 text-cyan-100 sm:px-4 sm:pt-3">
                  <p className="flex items-baseline gap-1.5 sm:gap-2">
                    <b className={`${display.className} ${styles.digit}`}>1</b>
                    <span className="font-mono text-xs">property</span>
                  </p>
                  <div key={`proof-${buggy}`} data-buggy={buggy} className={`${styles.verdict} mt-2 flex items-center gap-1.5 font-mono text-[.65rem] font-bold sm:text-xs`}>
                    <span aria-hidden="true" className="text-xl leading-none">{buggy ? "×" : "✓"}</span>{buggy ? "Failed" : "Proved"}
                  </div>
                  <p className="mt-2 text-xs text-cyan-100/85 sm:text-sm">{buggy ? "Counterexample found" : "All modeled inputs"}</p>
                </td>
              </tr>
            </tbody>
          </table>
          <p role="status" className="min-h-12 border-t border-white/15 px-2.5 py-2 font-mono text-[.69rem] leading-tight text-stone-200 sm:px-4 sm:text-xs">
            {buggy ? <><b className="text-orange-300">$0.125</b> returned {convert(witness)}¢. The rule requires {toCents(witness)}¢.</>
              : <><b className="text-cyan-200">Round to the nearest cent.</b> Half a cent rounds up.</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2.5 sm:px-2">
          <code className="text-xs text-stone-300">Math.{buggy ? "floor" : "round"}</code>
          <KeycapButton variant="vermilion" onClick={() => setBuggy(!buggy)} className="text-xs sm:text-sm"
            face={{ className: "px-2 sm:px-3" }}>
            {buggy ? "Use the fix" : "Try the bug"} <span aria-hidden="true">↵</span>
          </KeycapButton>
        </div>
      </div>
    </figure>
  );
}
