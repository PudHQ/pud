import { pudDexUrl, pudLog } from "@/lib/links";

const footerLink = "inline-flex min-h-11 items-center gap-1 rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function SiteFooter() {
  return (
    <footer className="home-case border-t border-neutral-200 py-3 font-mono text-credit text-neutral-600">
      <div className="home-inner flex flex-wrap items-center justify-between gap-x-6">
        <nav aria-label="More from Pud" className="flex flex-wrap gap-x-5">
          <a target="_blank" rel="noopener" className={footerLink} href={pudDexUrl}>PudDex <span aria-hidden="true">↗</span></a>
          <a target="_blank" rel="noopener" className={footerLink} href={pudLog}>The Pud Log <span aria-hidden="true">↗</span></a>
          <a className={footerLink} href="mailto:hello@pud.dev">hello@pud.dev</a>
        </nav>
        <a className={footerLink} href="https://rorz.io">by Rory McMeekin</a>
      </div>
    </footer>
  );
}
