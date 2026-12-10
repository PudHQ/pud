import { CopyEmail, WebLink } from "@/components/web-link";
import { PaperPin } from "@/components/paper-pin";
import { EntranceInk, MaterialEdge } from "@/features/home/entrance-mark";
import { AgentHatch } from "./agent-hatch";
import { DesktopOnly } from "./home-width";
import styles from "./rory-letter.module.css";

export function RoryLetter() {
  return (
    <section id="rory-letter" data-home-entrance aria-labelledby="letter-title" className={`home-case ${styles.chapter}`}>
      <div className={`home-inner ${styles.spread}`}>
        <article id="get-started" aria-labelledby="letter-title" className={styles.sheet}>
          <MaterialEdge material="paper" />
          <span aria-hidden="true" className={styles.holes}><i /><i /><i /></span>
          <PaperPin />
          <div className={styles.writing}>
            <h2 id="letter-title" data-home-cue="title" className={styles.title}><EntranceInk>A letter from Rory</EntranceInk></h2>
            <div className={styles.body}>
              <p data-home-cue="detail">Pud's something you can try today, but it's not really &quot;ready yet&quot; and subject to a lot of change.</p>
              <p>I'm looking for people to <u className={styles.emphasis}>help me</u> as much as I'm looking for people to try it out.</p>
              <p>If bringing Lean to the TypeScript ecosystem is something that excites you, reach out on <WebLink href="https://github.com/PudHQ/pud/issues">GitHub</WebLink> or <CopyEmail address="hello@pud.dev">email me</CopyEmail>!</p>
            </div>
            <img className={styles.signoff} src="/rory-letter/rory-signoff-carbon.webp" width="1088" height="360"
              alt="Rory McMeekin, signed R McMeekin" loading="lazy" decoding="async" />
          </div>
        </article>
        <DesktopOnly>
          <aside aria-label="Coding agent instructions" className={styles.margin}><AgentHatch /></aside>
        </DesktopOnly>
      </div>
    </section>
  );
}
