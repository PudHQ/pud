import { wordmark } from "@/app/fonts";
import { GitHubStarLink } from "@/features/github-star/star-link";
import { JoinWaitlistLink } from "@/features/waitlist/join-link";
import { WordmarkLetters } from "./wordmark-letters";
import { SiteHeaderTheater } from "./site-header-theater";

// Cut the transfer from the alpha of the actual mascot and brand type. Keeping
// the adhesive on this small layer also leaves the fixed spotlight viewport-sized.
function TransferCut() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute">
      <defs>
        <filter id="pud-brand-transfer" x="-10%" y="-22%" width="120%" height="152%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2" />
          <feGaussianBlur stdDeviation=".2" result="die" />
          <feFlood floodColor="#fffdf3" />
          <feComposite in2="die" operator="in" />
          <feDropShadow dx=".12" dy=".74" stdDeviation=".16" floodColor="#918671" floodOpacity=".88" />
          <feDropShadow dx=".35" dy="1.15" stdDeviation=".85" floodColor="#382b1f" floodOpacity=".39" result="stock" />
          <feMerge><feMergeNode in="stock" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
    </svg>
  );
}

export function SiteHeader({ onHome = true }: { onHome?: boolean }) {
  return (
    <header className="home-case site-header sticky top-0 z-70 isolate self-start rounded-b-xl">
      {onHome && <SiteHeaderTheater />}
      <TransferCut />
      <nav aria-label="Main" className="home-inner flex min-h-nav-height flex-wrap items-center justify-between gap-x-2 gap-y-1 pb-1 sm:gap-x-4 sm:pb-1.5">
        <a href="/" aria-label="Pud.dev home" aria-current={onHome ? "page" : undefined}
          className={`${wordmark.className} site-brand inline-flex min-h-11 shrink-0 items-center rounded-sm leading-none
            font-wordmark tracking-wordmark whitespace-nowrap text-wordmark-ink font-variation-wordmark
            text-[length:clamp(1rem,0.8rem+1.55vw,2.125rem)] focus-visible:outline-2
            focus-visible:outline-offset-2 focus-visible:outline-ink compact-nav:text-base small-phone:text-sm`}>
          <span className="site-transfer inline-flex items-center gap-1.5 px-0.75 py-1 sm:gap-2.5 sm:px-1.25">
            <img src="/pud.svg" alt="" width="1348" height="1372"
              className="site-mascot size-5 shrink-0 object-contain sm:size-7 lg:size-8" />
            <span className="relative block">
              <span className="site-wordmark-day block"><WordmarkLetters /></span>
              <span aria-hidden="true" className="site-wordmark-neon pointer-events-none invisible absolute inset-0">
                <span data-neon="pud">Pud</span><span data-neon="dot">.</span><span data-neon="dev">dev</span>
              </span>
            </span>
          </span>
        </a>
        <div className="site-key-bay relative isolate ms-auto flex items-center gap-1 rounded-lg p-0.75 small-phone:gap-0.75 sm:gap-2 sm:px-1.25">
          <GitHubStarLink />
          <JoinWaitlistLink />
        </div>
      </nav>
    </header>
  );
}
