import { display } from "@/app/fonts";
import styles from "./hero.module.css";
import { ProofComparison } from "./proof-comparison";
import { DesktopOnly } from "./home-width";

export function Hero() {
  return (
    <section data-home-entrance="existing" aria-labelledby="hero-title" className={`home-row relative isolate ${styles.hero}`}>
      <div className={`home-inner ${styles.layout}`}>
        <div className={`@container min-w-0 ${styles.copy}`}>
          <h1 id="hero-title" data-home-cue="existing" aria-label="Prove your TypeScript." className={`${display.className} ${styles.title}`}>
            <span aria-hidden="true" className={styles.line}><span className={styles.prove}>Prove</span>{" "}<span className={styles.your}>your</span></span>
            <span aria-hidden="true" className={`${styles.line} ${styles.language}`}><span className={styles.type}>Type</span><span className={styles.script}>Script</span><span className={styles.stop}>.</span></span>
          </h1>
          <DesktopOnly>
            <p className={styles.intro}>Formally verify properties about your TypeScript code using Lean, made easy with Pud</p>
            <div className={styles.actions}>
              <a href="#rory-letter" className={styles.source}>Read the letter <span aria-hidden="true">↓</span></a>
            </div>
          </DesktopOnly>
        </div>
        <DesktopOnly><ProofComparison opening={Math.random() < .5 ? 0 : 1} /></DesktopOnly>
      </div>
    </section>
  );
}
