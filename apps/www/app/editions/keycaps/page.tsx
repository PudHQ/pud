import type { Metadata } from "next";
import { display, wordmark } from "@/app/fonts";
import { KeycapSamples } from "@/features/editions/keycap-samples";

export const metadata: Metadata = {
  title: "Keycaps · Pud Editions",
  description: "Compare the finishes and press travel of Pud’s mechanical keys.",
};

export default function KeycapsPage() {
  return (
    <main className="min-h-svh bg-stone-50 px-gutter text-ink">
      <header className="mx-auto flex min-h-nav-height max-w-6xl items-center justify-between gap-4 border-b border-stone-300">
        <a href="/" className={`${wordmark.className} inline-flex min-h-11 items-center text-wordmark leading-none font-wordmark
          tracking-wordmark text-wordmark-ink font-variation-wordmark focus-visible:outline-2 focus-visible:outline-offset-2`}>
          Pud<span className="text-wordmark-dot">.</span><span className="text-wordmark-domain">dev</span>
        </a>
        <a href="/editions" className="inline-flex min-h-11 items-center font-mono text-sm font-bold underline underline-offset-4
          focus-visible:outline-2 focus-visible:outline-offset-2">Editions</a>
      </header>
      <section aria-labelledby="keycaps-title" className="mx-auto max-w-6xl pt-10 pb-16 sm:pt-16">
        <h1 id="keycaps-title" className={`${display.className} text-6xl leading-none tracking-tight sm:text-8xl`}>Keycaps.</h1>
        <p className="mt-2 mb-8 text-stone-700">Choose a finish, then move across the sample key or press it.</p>
        <KeycapSamples />
      </section>
    </main>
  );
}
