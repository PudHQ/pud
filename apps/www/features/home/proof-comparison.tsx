"use client";

import { useState } from "react";
import { display } from "@/app/fonts";
import { toCents } from "../../../../packages/pud/.examples/cents";
import { proofSource } from "./cents-example";

const prices = [
  [-2.50, -250], [-1, -100], [0, 0], [0.01, 1], [0.05, 5], [0.10, 10], [0.25, 25], [0.50, 50],
  [0.75, 75], [1, 100], [1.25, 125], [1.50, 150], [1.99, 199], [2.25, 225], [5, 500], [12.50, 1250],
] as const;
const asDollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const methods = ["floor", "round"] as const;
type Method = typeof methods[number];
const witness = 0.125;
const expectedCents = 13;
const eyebrow = "font-mono text-xs font-bold tracking-wider uppercase";

function Receipt({ convert }: { convert: (amount: number) => number }) {
  const passed = prices.filter(([amount, expected]) => convert(amount) === expected).length;
  return (
    <article aria-labelledby="receipt-title" className="proof-receipt order-last min-w-0 self-start bg-paper px-4 pt-4 pb-6 text-ink sm:px-6 md:order-none">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b-2 border-ink pb-2">
        <h3 id="receipt-title" className={`${display.className} text-2xl/none tracking-tight sm:text-3xl`}>Unit tests</h3>
        <span className={`${eyebrow} text-teal-800`}>{passed}/{prices.length} pass</span>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-x-3 sm:gap-x-6">
        {[0, prices.length / 2].map(start => (
          <table key={start} aria-label={`Unit tests ${start + 1} to ${start + prices.length / 2}`} className="w-full text-right font-mono text-[.68rem] leading-5 tabular-nums sm:text-xs sm:leading-6">
            <thead className="text-stone-600"><tr>
              <th scope="col" className="text-left font-normal">$ in</th>
              <th scope="col" className="font-normal">¢ out</th><th scope="col"><span className="sr-only">Pass</span></th>
            </tr></thead>
            <tbody>{prices.slice(start, start + prices.length / 2).map(([amount, expected]) => {
              const actual = convert(amount);
              return <tr key={amount}>
                <th scope="row" className="text-left font-semibold">{asDollars.format(amount)}</th>
                <td>{actual}</td>
                <td className="w-4 font-bold text-teal-800"><span aria-hidden="true">{actual === expected ? "✓" : "×"}</span><span className="sr-only">Expected {expected} cents, {actual === expected ? "pass" : "fail"}</span></td>
              </tr>;
            })}</tbody>
          </table>
        ))}
      </div>
      <p className="mt-3 border-t border-dashed border-stone-500 pt-2 text-sm">Every example lands on a whole cent.</p>
    </article>
  );
}

function Readout({ amount, label, color }: { amount: number; label: string; color: string }) {
  return <div className="min-w-0">
    <span className="block font-mono text-xs text-stone-300">{label}</span>
    <span className="sr-only">{amount} cents</span>
    <div aria-hidden="true" className={`mt-1.5 inline-flex items-baseline gap-px font-mono text-[clamp(2.65rem,6vw,4.6rem)] leading-none font-semibold tracking-tight tabular-nums ${color}`}>
      {String(amount).split("").map((digit, index) =>
        <span key={index === 0 ? "tens" : "units"} className="register-digit"><span key={digit}>{digit}</span></span>)}
      <span className="ml-0.5 self-start text-[.48em]">¢</span>
    </div>
  </div>;
}

export function ProofComparison() {
  const [method, setMethod] = useState<Method>("floor");
  const convert = method === "round" ? toCents : (amount: number) => Math.floor(amount * 100);
  const returned = convert(witness);
  const fixed = method === "round";

  return (
    <section id="proof-comparison" aria-labelledby="comparison-title" className="home-case overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 text-white shadow-md">
      <div className="home-inner py-6 sm:py-8">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h2 id="comparison-title" className={`${display.className} text-4xl/none tracking-tight sm:text-5xl/none lg:text-6xl/none`}>The half-cent bug.</h2>
            <p className="mt-2 text-sm text-stone-200 sm:text-base">Round dollars to the nearest cent. Half a cent rounds up.</p>
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-1.5 font-mono text-xs text-stone-300">Choose the implementation</legend>
            <div className="inline-flex rounded-lg border border-zinc-600 bg-zinc-950 p-1">
              {methods.map(name => <label key={name} className="cursor-pointer">
                <input type="radio" name="cents-method" value={name} checked={method === name}
                  onChange={() => setMethod(name)} className="peer sr-only" />
                <span className="inline-flex min-h-11 items-center rounded px-3 font-mono text-sm text-stone-300 peer-checked:bg-paper peer-checked:font-bold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-cyan hover:text-white sm:px-4">Math.{name}</span>
              </label>)}
            </div>
          </fieldset>
        </header>
        <div className="home-panel-gap mt-5 grid gap-y-6 sm:mt-6 md:grid-cols-2">
          <Receipt convert={convert} />
          <article aria-labelledby="property-title" className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-zinc-600 pb-2">
              <h3 id="property-title" className={`${display.className} text-2xl/none tracking-tight sm:text-3xl`}>One Pud property</h3>
              <a href={proofSource} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-mono text-xs text-cyan-200 underline underline-offset-3 hover:text-white focus-visible:outline-2">Proof source ↗</a>
            </div>
            <pre className="my-3.5 whitespace-pre-wrap wrap-anywhere font-mono text-xs/5 text-stone-200 sm:text-sm/5"><code>{'expect(toCents(amount)).toExactly(\n  pud.number().nearestIntegerTo(\n    amount * 100, { ties: '}<span className="text-amber-200">"up"</span>{' }\n  )\n);'}</code></pre>
            <div className="rounded-lg border border-zinc-700 bg-black px-3.5 py-3 shadow-inner sm:px-4">
              <div className="mb-2 font-mono text-xs text-stone-200">Math.{method}(<strong className="text-white">{witness}</strong> × 100)</div>
              <div className="flex items-end gap-x-6 sm:gap-x-9">
                <Readout amount={returned} label="Returned" color={fixed ? "text-teal-200" : "text-orange-300"} />
                <Readout amount={expectedCents} label="Required" color="text-stone-100" />
              </div>
            </div>
            <p role="status" className="mt-3 text-sm leading-snug text-stone-200">
              <strong className={`mr-2 font-mono ${fixed ? "text-teal-200" : "text-orange-300"}`}>{fixed ? "PASS" : "FAIL"}</strong>
              {" "}{fixed ? "Lean proved the rule for every modeled JavaScript number." : "Pud found a price the tests missed. Bun replayed it at $0.125."}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
