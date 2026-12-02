import { display } from "@/app/fonts";
import { BarReplay } from "./replay";

export function QaBarSection() {
  return (
    <section id="qa-bar" aria-labelledby="qa-bar-title" className="home-row scroll-mt-nav-height">
      <h2 id="qa-bar-title" className={`${display.className} home-inner pb-5 text-4xl/[.95] tracking-tight text-balance text-ink sm:pb-7 sm:text-5xl/[.95] lg:text-6xl/[.95]`}>
        A QA engineer walks into a bar.
      </h2>
      <BarReplay />
    </section>
  );
}
