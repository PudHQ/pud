import { wordmark } from "@/app/fonts";
import { KeycapLink } from "@/components/keycap";
import { NpmKey } from "@/components/npm-key";
import { WordmarkLetters } from "@/components/wordmark-letters";
import { repositoryUrl } from "@/lib/links";

export function MobileMasthead() {
  return <header className="home-row border-b border-stone-400/60 bg-paper md:hidden">
    <div className="home-inner flex min-w-0 items-center justify-center py-5">
      <a href="/" aria-label="Pud.dev home" aria-current="page"
        className={`${wordmark.className} inline-flex items-center gap-2 rounded-sm font-wordmark text-[clamp(2.4rem,11.2vw,4.8rem)] leading-none tracking-wordmark text-wordmark-ink font-variation-wordmark focus-visible:outline-2 focus-visible:outline-offset-4`}>
        <img src="/pud.svg" alt="" width="1348" height="1372" className="h-auto w-[clamp(3rem,14vw,6rem)]" />
        <span><WordmarkLetters /></span>
      </a>
    </div>
  </header>;
}

export function MobileLearnMore() {
  return <nav aria-labelledby="mobile-learn-more" className="home-inner grid gap-2.5 md:hidden">
    <h2 id="mobile-learn-more" className="font-mono text-sm font-bold text-stone-700">Learn More</h2>
    <div className="flex flex-wrap items-center gap-3">
      <KeycapLink variant="gloss-black" href={repositoryUrl} className="h-13 min-w-30"
        face={{ contentClassName: "flex items-center gap-2 text-base" }}>
        <span aria-hidden="true" className="size-6 bg-octocat-relief bg-size-(--background-size-octocat-relief) bg-left bg-no-repeat" />GitHub
      </KeycapLink>
      <NpmKey className="h-13 w-[7.1rem]" />
    </div>
  </nav>;
}

export function MobileDesktopNote() {
  return <footer className="home-inner mb-4 border-t border-stone-300 pt-4 md:hidden">
    <p className="max-w-[46ch] text-pretty text-sm leading-relaxed text-stone-700">There's a much cooler version of this website which is currently desktop-only!</p>
  </footer>;
}
