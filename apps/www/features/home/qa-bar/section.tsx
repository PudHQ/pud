import { display } from "@/app/fonts";
import { BarReplay } from "./replay";

export function QaBarSection() {
  return (
    <section id="qa-bar" aria-labelledby="qa-bar-title" className="home-case case-shell scroll-mt-nav-height rounded-2xl">
      <div className="home-inner min-w-0 py-5 sm:py-7">
        <h2 id="qa-bar-title" className={`${display.className} pb-4 text-3xl/none tracking-tight
          text-balance text-ink sm:pb-5 sm:text-5xl/none`}>
          A QA engineer walks into a bar.
        </h2>
        <BarReplay />
      </div>
    </section>
  );
}
