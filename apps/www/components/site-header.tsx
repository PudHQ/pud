import { wordmark } from "@/app/fonts";
import { GitHubStarLink } from "@/features/github-star/star-link";
import { JoinWaitlistLink } from "@/features/waitlist/join-link";
import { SiteHeaderTheater } from "./site-header-theater";

export function SiteHeader() {
  return (
    <header className="home-case site-header sticky top-0 z-70 isolate self-start rounded-b-xl shadow-sm
      before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-b-xl
      before:border-b before:border-stone-400/55 before:bg-paper/95 before:backdrop-blur-md">
      <SiteHeaderTheater />
      <nav aria-label="Main" className="home-inner flex min-h-nav-height flex-wrap items-center justify-between gap-1 compact-nav:gap-0 sm:gap-2">
        <a href="/" aria-label="Pud.dev home" aria-current="page"
          className={`${wordmark.className} site-brand inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm leading-none
            font-wordmark tracking-wordmark whitespace-nowrap text-wordmark-ink font-variation-wordmark
            text-[length:clamp(1.125rem,0.8rem+1.65vw,2.35rem)] focus-visible:outline-2
            focus-visible:outline-offset-3 focus-visible:outline-ink compact-nav:gap-1 small-phone:text-sm sm:gap-2.5`}>
          <img src="/pud.svg" alt="" width="1348" height="1372"
            className="site-mascot size-7 shrink-0 object-contain small-phone:size-5 sm:size-8 lg:size-9" />
          <span className="relative">
            <span className="site-wordmark-day block">Pud<span className="text-wordmark-dot">.</span><span className="text-wordmark-domain">dev</span></span>
            <span aria-hidden="true" className="site-wordmark-neon pointer-events-none invisible absolute inset-0">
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
