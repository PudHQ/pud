import { wordmark } from "@/app/fonts";
import { GitHubStarLink } from "@/features/github-star/star-link";
import { JoinWaitlistLink } from "@/features/waitlist/join-link";
import { SiteHeaderTheaterFallback } from "./site-header-theater";

export function SiteHeader() {
  return (
    <header className="home-case site-header sticky top-0 z-70 isolate self-start rounded-b-xl shadow-sm
      before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-b-xl
      before:border-b before:border-stone-400/55 before:bg-paper/95 before:backdrop-blur-md">
      <SiteHeaderTheaterFallback />
      <nav aria-label="Main" className="home-inner flex min-h-nav-height flex-wrap items-center justify-between gap-1 compact-nav:gap-0 sm:gap-2">
        <a href="/" aria-label="Pud.dev home" aria-current="page"
          className={`${wordmark.className} inline-flex min-h-11 items-center rounded-sm text-wordmark leading-none
            font-wordmark tracking-wordmark whitespace-nowrap text-wordmark-ink font-variation-wordmark
            focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink small-phone:text-base`}>
          <span className="relative">
            <span className="site-wordmark-day block">Pud<span className="text-wordmark-dot">.</span><span className="text-wordmark-domain">dev</span></span>
            <span aria-hidden="true" className="site-wordmark-neon pointer-events-none absolute -inset-x-6 -inset-y-5 px-6 py-5 opacity-0">
              <span data-neon="pud">Pud</span><span data-neon="dot">.</span><span data-neon="dev">dev</span>
            </span>
          </span>
        </a>
        <div className="ms-auto flex items-center gap-1.5 compact-nav:gap-1 sm:gap-3">
          <GitHubStarLink />
          <JoinWaitlistLink />
        </div>
      </nav>
    </header>
  );
}
