---
author: codex
date: 2026-12-09
updated-at: 2026-12-10
summary: The input displays, motion, spring release, and loading behavior of the cartridge rack and glass proofs on the Pud homepage.
tags: [frontend, motion, webgl, codex]
---
# Motion for the proof tower

> [!WARNING]
> This note was written by an LLM. Its content may be hard to read as a result. Feel free to [open a PR](https://github.com/PudHQ/pud/compare) to fix this note. [[First Mate's Log/about-the-first-mates-log#Why keep these notes?|Read more here]] on the rationale behind AI-generated notes.

Resend’s founding designer Zeh Fernandes describes using a physical object to give email infrastructure a recognizable shape. Pud’s subject suggested a different object. A rack of grey test cartridges rises from below. One flashes red and springs out, leaving an open socket. Selecting **Proofs** replaces the rack with a slower column of clear, engraved glass. The shared viewpoint lets you compare the silhouettes directly. [Spline’s interview with Fernandes](https://spline.design/customers/resend) · [[First Mate's Log/Frontend/landing-page-proof-reader|The landing page proof reader]]

## Ten motion references

| Reference | What we took from it |
| --- | --- |
| [Emil Kowalski on interruptible animation](https://x.com/emilkowalski/status/2130408379206033658) | A second press should reverse a transition from its present position. |
| [Jakub Krehel on transform and layout](https://x.com/jakubkrehel/status/2113292054151270727) | Set the headline at its final width first, then move the words inside that space. |
| [Rauno Freiberg on attention and layout shift](https://x.com/raunofreiberg/status/2125641835003654572) | Give the headline a short entrance. Leave the surrounding copy and action still. |
| [Jhey Tompkins on depth and light](https://x.com/jh3yy/status/2127591669562519569) | A change in light should describe a particular surface. Keep the red glow local to the brick that hits. |
| [GSAP on Josiah Benjamin Etuk and Adebisi Victor’s split type](https://x.com/greensock/status/2126313040895197438) | Design the still composition alongside the moving one. Their showcase includes reduced motion. |
| [Fran Beltrá’s glass study](https://x.com/byfranbeltra/status/2128866058761343215) | A bright edge and darker interior can communicate glass even when the camera is still. |
| [Made With GSAP on collisions](https://x.com/madewithgsap/status/2125954160852160550) | Time the color change to the point of contact. The rebound makes the collision readable without color. |
| [Matt Perry on idle frame callbacks](https://x.com/mattgperry/status/2129860389655752991) | Stop requesting frames when the scene has nothing to draw. Hiding a moving object alone still leaves work running. |
| [Codrops on the Loopsii landing page](https://x.com/codrops/status/2126578077408837829) | The object determines how it moves. A loose brick can fall and turn. The glass courses stay together as they rise. |
| [Sam Selikoff on a blinking writing interface](https://x.com/samselikoff/status/1967952111246750013) | Let a visitor read in peace. The title settles, and both views stay still under reduced motion. |

Three choices recurred across the examples. Keep input responsive through a transition. Let the change in the object explain what happened. Give the reader a resting state. For the headline, Kowalski’s [entrance easing examples](https://emilkowal.ski/ui/7-practical-animation-tips) explain why a movement that starts promptly and decelerates feels responsive. Adam Argyle’s [split-text demonstration](https://web.dev/articles/building/split-text-animations) shows how to keep the whole sentence available when motion is reduced.

## What the animation represents

The cartridge labels show 256 function names with their input types. A cartridge can fail anywhere along the visible rack, and seated cartridges continue past the upper edge. The feed advances one course about every 0.91 seconds. The failures illustrate sampling. The page does not execute those functions or claim to have discovered bugs in them. [Label bank](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/bank.ts) · [Tower model](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/model.ts)

### Cartridge release

Two thin walls meet at the back corner of the rack. Alternate shelves feed towards the left and right of the frame. Both sets have keyed sockets, four lengthwise runners, and a continuous front crossbar. The gold contacts go on the end that enters the socket. On the opposite end a domed pilot glows bright red on failure. A smaller square light repeats the signal beside the printed label. The lit nose casts a little red light as the case passes its neighbors.

One slim black post joins the exposed shelf corners. Each crossbar meets a collar on the post. The post and sockets share the shelf mesh, including its shadow pass. After the warning flashes the failed cartridge holds red and rattles in the socket for 300 ms. At release it moves straight out under spring pressure. The mechanism stays inside the socket. Friction slows the cartridge until its tail clears the rail, then a short contact at the lip sets it turning. Only the nearby supports react. At the first release the case moves 0.262 model units in one 60 Hz frame. It reaches peak speed in 11 ms and clears the guide in 179 ms. [Release model](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/release.ts) · [Rack geometry](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/rack.ts)

The pale dot-matrix lid shows the values going into the function named on the flank. Each of 256 functions has 32 sample slots with the correct number of arguments. Opaque objects and callbacks use short fixture handles. A zero-argument function shows its sample number and `()`. Individual registers update 17–24 times per second. At the first fault pulse the incoming value freezes for the rest of the flight. The top display, round pilot, square repeater and red spill share one signal. [Input bank](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/inputs.ts) · [Register clock](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/register.ts)

The shader reads a 5 × 7 glyph set and the formatted arguments from one 405,020-byte single-channel texture uploaded at startup. The letters keep their physical proportions through a turn. Motion blur begins on the first moving frame. It integrates 32 positions and orientations from the most recent 168 ms. The shadow and stationary cases draw first. A coarse bevel carries the streaks of case material, printed stock and LED light. The detailed current pose draws last, with most of the weight on its leading end. Drawing the opaque nose first had hidden much of its own light trail. Both the seated rattle and the rack stay sharp. The [earlier illustrated lids](https://github.com/PudHQ/pud/tree/main/press/landing-page/cartridge-labels) stay in the design archive.

The lower shelves pass through a shallow bank of fog. The same density is evaluated for the back wall, rails and moving cartridges, so a shelf at the back fades more than the lip of that shelf. Above the bank, and away from it at either side, the scene keeps its original contrast.

### Glass and first paint

The stack rises half a model unit per second. Its eight mixed-height blocks range from 1.52 to 3.82 units tall, so a block takes 3.04 to 7.64 seconds to pass a fixed point. Each is 3.02 units wide with a 0.020-unit polished edge and a 0.072-unit air gap to its neighbor. The shader traces the matching curve on the rear face. This keeps the rear edge visible through the engraving. Sixteen checked examples pair a signature on one face with its specification on the next. [Glass material](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-tower/prism.ts)

The white beam meets a flat face, bends toward the surface normal inside the glass and leaves through the polished radius on the right. The beam, its internal reflection and the exterior spectrum share contact points. Each engraved face shows the interior light along the refracted viewing ray. Moving the pointer changes which part of the beam is visible behind the lettering. The rack and glass both ease the camera horizontally and vertically.

The incoming white core starts just outside the camera’s left edge and passes behind the headline. Only the letters cast a shadow there. The projected exit paths bound a continuous spectrum with a softer halo at its edges. The seven wavelengths cover 430 to 656 nm. Their indices interpolate measured values from four SCHOTT stocks, including [N-BK7](https://media.schott.com/api/public/content/41e799d0bf874807a0bb8e702fbb75b5?v=54856406) and [N-SF5](https://us.shop.schott.com/advanced-optics/en/Optical-Glass/N-SF5/c/glass-N-SF5). Vercel’s [original Next.js Conf prism](https://vercel.com/blog/building-an-interactive-webgl-experience-in-next-js) made the rainbow visible in the glass itself. Its [later prism breakdown](https://tympanus.net/codrops/2026/09/03/from-rays-to-meshes-building-vercels-prism-with-vgpu/) describes joining solved wavelength paths with strips of geometry. Pud uses a precomputed table for the fixed cross section. Concentrated reflections receive a 10% lift before mapping to SDR white.

The view selector has two native radio inputs inside mechanical keys. The film follows the cut of their night-gray housing, and a continuous three-pixel rail closes the lower edge at the hero seam. Arrow keys switch modes. The pink Proofs key has a white legend, a narrow dark outline and a pilot that casts light onto the cap when selected. The view selector works from the server-rendered HTML and can reverse an in-progress transition. The live renderer starts from the radio already selected, including a choice made before hydration.

The old colored cartridges that flashed on reload came from stale still images. The first HTML response now chooses a poster from the same camera, seed and playhead as the live renderer. Both modes have versioned WebPs, and the test suite detects changes to their renderer, inputs or glyphs. The rack still is 1080 × 1080. The 4320 × 1080 Proofs still preserves the beam entering from far to the left. Reduced motion uses those images. Scrolling the hero offscreen stops its render loop. [Poster generation](https://github.com/PudHQ/pud/blob/main/apps/www/README.md#first-paint-and-proof-tower-artwork)

**Read the proof** links to a real rounding property. The quickstart shows how to run it. The example `0.125` corresponds to exactly 12.5 cents in binary64. The rule rounds it to 13 where a floor implementation gives 12. [Proof sidecar](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/cents.proof.ts) · [[First Mate's Log/Verification/Lean/measuring-typescript-to-lean-coverage|Cents mutation results]] · [[Handbook/Engineering/reading-a-proof-result|Reading a proof result]]

## Verification

The display, pulse timing, ejection and front post have separate regression checks. A 240 Hz sweep sampled 288 departures over eight seeds. Even the conservatively enlarged, rotating cartridge bounds cleared the widest collar of the front post on both outlet axes. The shelf tests intersect the post mesh at the two lip heights and compare end rings across repeats. [Display tests](https://github.com/PudHQ/pud/blob/main/apps/www/test/proof-display.test.ts) · [Flight tests](https://github.com/PudHQ/pud/blob/main/apps/www/test/proof-tower.test.ts) · [Rack tests](https://github.com/PudHQ/pud/blob/main/apps/www/test/proof-rack.test.ts)

A final camera sweep used the hardware-backed Mac in-app browser on 2026-12-10. Each cell below summarizes 359 warm frame intervals under continuous two-axis pointer input. All four runs averaged 120 fps and recorded zero intervals over 25 ms. The phone-sized view used the same Mac GPU. These are local measurements.

| Mode | Drawing buffer | 95th-percentile frame interval | Median GPU time | Peak draws |
| --- | --- | --- | --- | --- |
| Unit tests | 1648 × 850 | 9.0 ms | 4.36 ms | 8 |
| Proofs | 1648 × 850 | 8.4 ms | 5.06 ms | 4 |
| Unit tests | 644 × 1269 | 8.4 ms | 3.10 ms | 8 |
| Proofs | 644 × 1269 | 8.4 ms | 4.83 ms | 4 |

Earlier cold-reload sampling saw five intervals above 25 ms during startup. The [optics tests](https://github.com/PudHQ/pud/blob/main/apps/www/test/proof-optics.test.ts) check the glass dimensions, beam contacts, left-edge reach and continuity of the exit fan.

Each of the four shipped posters matched a fresh render byte for byte. With WebGL creation disabled for the hero, it showed the current 1080-pixel test still. Switching the selector under reduced motion loaded the other still and left the frame count at zero. In a separate scroll to the footer the offscreen hero’s frame count stayed fixed throughout the mascot reveal. Four exposed background pixels near the bottom of the desktop hero measured RGB (0, 0, 0).
