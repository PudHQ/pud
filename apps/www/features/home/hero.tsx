import { display } from "@/app/fonts";
import { KeycapLink } from "@/components/keycap";
import { ProofComparison } from "./proof-comparison";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="home-case case-shell rounded-2xl">
      <div className="home-inner grid items-center gap-6 py-6 sm:gap-8 sm:py-8 md:grid-cols-2 lg:gap-10">
        <div className="@container min-w-0">
          <h1 id="hero-title" className={`${display.className} text-[length:clamp(2.9rem,14.2cqw,5.1rem)] leading-[.93] tracking-tight`}>
            Prove your{" "}
            <span className="block text-wordmark-domain">TypeScript.</span>
          </h1>
          <p className="mt-5 max-w-94 text-base leading-relaxed text-neutral-700 lg:mt-6 lg:text-xl">
            Write a property in TypeScript. Pud uses Lean to prove it for every input it covers.
          </p>
          <KeycapLink href="#get-started" variant="maroon" className="mt-5 lg:mt-7"
            face={{ className: "px-3.5 sm:px-5" }}>
            Get started <span aria-hidden="true" className="font-mono">↓</span>
          </KeycapLink>
        </div>
        <ProofComparison />
      </div>
    </section>
  );
}
