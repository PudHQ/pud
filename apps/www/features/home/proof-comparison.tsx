"use client";

import { useId, useRef, useState } from "react";
import { KeycapRadio, KeycapSheen } from "@/components/keycap";
import { MaterialEdge } from "./entrance-mark";
import { desktopQuery } from "./home-width";
import { useTower } from "./use-tower";
import { posterFilm,proofFilm,proofPosterAspect,proofPosterAxis } from "./proof-tower/composition";
import type { Opening } from "./proof-tower/opening";
import stills from "./proof-tower/stills.json";
import styles from "./proof-instrument.module.css";

// A hidden <img src> is still fetched by the HTML preload scanner. Give it a
// media-qualified source so the compact page never downloads the tower plates.
const emptyPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function ProofComparison({ opening }: { opening: Opening }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const framing = useRef<HTMLDivElement>(null);
  const select = useRef<((value: boolean) => void) | undefined>(undefined);
  const proofChoice = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState(false);
  const group = useId();
  useTower(canvas, framing, proofChoice, select, setLive, opening);

  function choose(value: boolean) {
    select.current?.(value);
  }

  return (
    <figure id="proof-comparison" aria-label="Unit tests and proofs" data-live={live || undefined} className={styles.stage}>
      <div className={styles.view} aria-hidden="true">
        <div ref={framing} className={styles.framing}>
          <picture><source media={desktopQuery} srcSet={stills.openings[opening].tests} />
            <img className={styles.testsPoster} src={emptyPixel} alt="" width="1080" height="1080" fetchPriority="high" />
          </picture>
          <picture><source media={desktopQuery} srcSet={stills.openings[opening].proof} />
            <img className={styles.proofPoster} style={{left:`${(0.5-proofFilm.offset)*100}%`,translate:`${-100*proofPosterAxis}% -50%`,width:`min(${100*proofPosterAspect*posterFilm/proofFilm.width}cqw,${100*proofPosterAspect*posterFilm/proofFilm.height}cqh)`}} src={emptyPixel} alt="" width={1080*proofPosterAspect} height="1080" loading="lazy" />
          </picture>
        </div>
        <canvas ref={canvas} className={styles.scene} />
      </div>
      <fieldset className={styles.selector}>
        <legend className="sr-only">Compare coverage</legend>
        <MaterialEdge material="metal" />
        <KeycapRadio name={group} value="tests" defaultChecked onChange={() => choose(false)} className={styles.modeKey}>
          <span aria-hidden="true" className={styles.pilot} />Unit tests
        </KeycapRadio>
        <KeycapRadio name={group} value="proof" variant="pink" ref={proofChoice} onChange={() => choose(true)}
          className={`${styles.modeKey} ${styles.proofKey}`} face={{ overlay: <KeycapSheen className={styles.proofSheen} /> }}>
          <span aria-hidden="true" className={styles.pilot} />Proofs
        </KeycapRadio>
      </fieldset>
      <figcaption className="sr-only">A rack of illustrative unit tests rises. Each cartridge carries a function name and its input types. A display on top cycles through sample inputs. When a sample fails, its value freezes. The cartridge rattles with its lamp lit red, then springs out of the rack. In Proofs, a column of clear, faceted glass rises slowly. Slim air gaps separate blocks of different heights. Each carries a function signature on one face and its specification on the next. White light bends at the front of the glass. It catches the polished right edge, sending a spectrum into the air and a fainter reflection back through the block. Through each gap the light stays white.</figcaption>
    </figure>
  );
}
