import { display, wordmark } from "@/app/fonts";
import { alphaEntryPath, npmPackage, pudDexUrl, pudLog, repositoryUrl } from "@/lib/links";
import { EntranceInk, MaterialEdge } from "@/features/home/entrance-mark";
import { CopyEmail, WebLink } from "./web-link";
import { linkAttributes, wwwOrigin } from "@pud/navigation";
import { FooterPeek } from "./footer-peek";
import styles from "./site-footer.module.css";

const groups = [
  { title: "Develop", label: "Developer resources", links: [
    ["Get started", "/get-started"],
    ["npm package", npmPackage],
    ["GitHub", repositoryUrl],
  ] },
  { title: "Explore", label: "Explore Pud", links: [
    ["PudDex", pudDexUrl],
    ["The Pud Log", pudLog],
    ["Editions", "/editions"],
  ] },
] as const;

function FooterLink({ href, name, current = false }: { href: string; name: string; current?: boolean }) {
  const external = linkAttributes(href, wwwOrigin).target === "_blank";
  return (
    <WebLink href={href} className={styles.link}
      aria-current={current ? "page" : undefined} aria-label={external ? `${name} (opens in a new tab)` : undefined}>
      <span>{name}</span>
      {external && <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none"
        stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 3H3.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V8M8 8l5-5M9.5 3H13v3.5" />
      </svg>}
    </WebLink>
  );
}

export function SiteFooter({ currentPath }: { currentPath?: string }) {
  return (
    <footer id="footer" data-home-entrance className="home-row footer-chassis relative isolate overflow-clip text-sm text-stone-800">
      <div className="home-inner relative pt-8 sm:pt-12">
        <MaterialEdge material="metal" />
        <div className={styles.directory}>
          <div className={styles.imprint}>
            <p data-home-cue="title" className={`${wordmark.className} ${styles.wordmark} font-wordmark tracking-wordmark text-wordmark-ink font-variation-wordmark`}>
              <EntranceInk>Pud<span className="text-wordmark-dot">.</span><span className="text-wordmark-domain">dev</span></EntranceInk>
            </p>
            <FooterLink href={alphaEntryPath} name="Join the waitlist" />
          </div>
          {groups.map(({ title, label, links }) =>
            <nav key={title} aria-label={label} className="min-w-0">
              <h2 data-home-cue="ink" className={styles.legend}>{title}</h2>
              <ul className={styles.destinations}>
                {links.map(([name, href]) => <li key={href}><FooterLink href={href} name={name} current={href === currentPath} /></li>)}
              </ul>
            </nav>
          )}
        </div>
        <div className={styles.byline} id="colophon">
          <FooterLink href="https://rorz.io" name="By Rory McMeekin" />
          <CopyEmail address="hello@pud.dev" className={styles.link} />
        </div>
      </div>
      <div className="home-inner grid min-h-svh content-end justify-items-center">
        <FooterPeek>
          <img src="/pud.svg" alt="" width="1348" height="1372" loading="lazy" className={`h-auto w-full ${styles.character}`} />
          <figcaption className={`${display.className} ${styles.speech} footer-bubble relative rounded-xl bg-white px-2.5 py-2 text-[length:clamp(1.25rem,4vw,3.5rem)] leading-[.98] tracking-tight text-wordmark-ink sm:px-5 sm:py-4`}>
            Didn’t think you’d scroll <span className="text-wordmark-domain">this far down!</span>
          </figcaption>
        </FooterPeek>
      </div>
    </footer>
  );
}
