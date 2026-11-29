import { display } from "@/app/fonts";
import { KeycapLink } from "@/components/keycap";

const searchCases = [
  [[], 7n, -1n],
  [[7n], 7n, 0n],
  [[3n], 7n, -1n],
  [[7n, 3n], 7n, 0n],
  [[3n, 7n], 7n, 1n],
  [[7n, 7n, 3n], 7n, 0n],
  [[3n, 7n, 7n], 7n, 1n],
  [[3n, 4n, 7n], 7n, 2n],
  [[1n, 2n, 3n], 7n, -1n],
  [[-7n, 0n, 7n], -7n, 0n],
  [[7n, -7n, 0n], -7n, 1n],
  [[1n, 0n, 0n], 0n, 1n],
  [[0n, 0n, 0n], 0n, 0n],
  [[5n, 4n, 3n, 2n], 2n, 3n],
  [[3n, 2n, 3n, 2n], 3n, 0n],
  [[4n, 2n, 2n, 5n], 2n, 1n],
] as const;

const testRows = searchCases.map(([values, target, index]) =>
  `  [[${values.map(value => `${value}n`).join(", ")}], ${target}n, ${index}n],`,
).join("\n");

const proofSource = "https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/linear-search.proof.ts";
const bay = "flex min-w-0 flex-col";
const panelHeading = "home-panel-content flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-ink sm:py-4";
const code = "min-w-0 whitespace-pre-wrap wrap-anywhere font-mono text-xs leading-5 sm:text-sm";

export function ProofComparison() {
  return (
    <section id="proof-comparison" aria-label="Unit tests and a Pud proof" className="home-case case-shell overflow-hidden rounded-2xl">
      <div className="col-span-full grid min-w-0 lg:grid-cols-2">
        <article aria-labelledby="replace-this" className={`${bay} bg-stone-50`}>
          <header className={`${panelHeading} border-b border-red-900/40 bg-vermilion`}>
            <h2 id="replace-this" className={`${display.className} text-3xl leading-none tracking-tight`}>Replace this</h2>
            <p className="font-mono text-xs font-semibold">{searchCases.length} unit-test cases</p>
          </header>
          <pre className={`${code} home-panel-content py-4 text-stone-700 sm:py-5`}>
            <code><span className="font-semibold text-wordmark-domain">{"test.each([\n"}</span>{testRows}
              {"\n] as const)(\n  \"first match\",\n  (xs, target, index) => {\n"}
              {"    expect(\n      linearSearch(xs, target),\n    ).toBe(index);\n  },\n);"}
            </code>
          </pre>
        </article>
        <article aria-labelledby="with-this" className={`${bay} border-t border-stone-500 bg-zinc-950 lg:border-s lg:border-t-0`}>
          <header className={`${panelHeading} border-b border-cyan-950/70 bg-cyan`}>
            <h2 id="with-this" className={`${display.className} text-3xl leading-none tracking-tight`}>With this</h2>
            <p className="font-mono text-xs font-semibold">1 Pud + Lean statement</p>
          </header>
          <div className="flex flex-1 flex-col text-stone-100">
            <pre className={`${code} home-panel-content py-4 sm:py-5`}>
              <code><span className="text-cyan">it</span>{`("finds the first match or -1", {
  values: pud.array(pud.bigint()),
  target: pud.bigint(),
}, ({ values, target }) => {
  expect(linearSearch(values, target))
    .to(pud.bigint().satisfies(
      lean.ref("LinearSearch.firstMatch",
        values, target),
    ));
})`}<span className="text-cyan">{'.by(lean.ref("LinearSearch.correct"));'}</span></code>
            </pre>
            <div className="home-panel-content mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/15 py-3 sm:py-4">
              <p className="max-w-60 text-sm text-stone-300">
                First matching index or <code>-1n</code> for every bigint list and target.
              </p>
              <KeycapLink href={proofSource} target="_blank" rel="noopener" variant="cyan" className="shrink-0">
                View proof source <span aria-hidden="true" className="font-mono">↗</span>
              </KeycapLink>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
