import { display } from "@/app/fonts";
import { EntranceInk, MaterialEdge } from "../entrance-mark";
import { BarReplay } from "./replay";
import styles from "./showdown.module.css";

export function QaBarSection() {
  return (
    <section id="qa-bar" data-home-entrance aria-labelledby="qa-bar-title" className={`home-row scroll-mt-nav-height ${styles.chapter}`}>
      <div aria-hidden="true" className={styles.perforation}><MaterialEdge material="perforation" /></div>
      <h2 id="qa-bar-title" data-home-cue="title" className={`${display.className} home-inner ${styles.quotation}`}>
        <span aria-hidden="true" className={styles.openQuote}><i>“</i></span>
        <EntranceInk>
          <span className={styles.phrase}>A QA engineer</span>{" "}
          <span className={styles.phrase}>walks into a <span className="whitespace-nowrap">bar.<span aria-hidden="true" className={styles.closeQuote}><i>”</i></span></span></span>
        </EntranceInk>
      </h2>
      <BarReplay />
    </section>
  );
}
