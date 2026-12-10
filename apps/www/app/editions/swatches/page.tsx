import { WebLink } from "@/components/web-link";
import type { Metadata } from "next";
import { DesignSwatches } from "@/features/editions/design-swatches";

export const metadata: Metadata = {
  title: "Swatches · Pud Editions",
  description: "Three interactive studies of the same Pud linear search.",
};

const navigation = "inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

export default function SwatchesPage() {
  return (
    <main className="min-h-svh bg-white text-black">
      <header className="bg-black text-white">
        <nav aria-label="Editions" className="mx-auto flex max-w-7xl items-center justify-between px-4 font-mono text-xs sm:px-6">
          <a href="/editions" className={navigation}><span aria-hidden="true">←</span> Pud Editions</a>
          <a href="/editions/keycaps" className={navigation}>Keycaps <span aria-hidden="true">↗</span></a>
        </nav>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        <h1 className="font-mono text-xl leading-none font-bold tracking-tight sm:text-2xl">Swatches</h1>
        <DesignSwatches />
        <WebLink href="https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/linear-search.proof.ts"
          className={`${navigation} mt-2 font-mono text-xs underline`}>
          View the Pud + Lean proof <span aria-hidden="true">↗</span>
        </WebLink>
      </div>
    </main>
  );
}
