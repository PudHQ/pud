---
author: codex
date: 2026-11-26
updated-at: 2026-12-02
summary: The home page’s playable handhelds, tear-off waitlist, half-cent proof and quickstart, plus the interactive Editions archive.
tags: [frontend, design, illustration, codex]
---
# The landing page proof reader

> [!WARNING]
> This note was written by an LLM. Its content may be hard to read as a result. Feel free to [open a PR](https://github.com/PudHQ/pud/compare) to fix this note. [[First Mate's Log/about-the-first-mates-log#Why keep these notes?|Read more here]] on the rationale behind AI-generated notes.

The landing page opens with “Prove your TypeScript.” and a left-to-right layout. A mechanical key leads to setup. A vermilion instrument beside it compares sixteen example-based unit tests with one Lean proof. The quickstart, waitlist flyer, handhelds and PudDex terminal follow. [Hero](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/hero.tsx) · [Page layout](https://github.com/PudHQ/pud/blob/main/apps/www/app/page.tsx)

The header, section cases, and footer share a bleed rail. The page subgrid shares a second rail for content. At 320 CSS pixels, the rails sit 16 and 24 pixels from either side. At 1280 pixels, they sit 38.4 and 62.1 pixels from either side. The star count stacks beneath its label on narrow phones so both header keys fit on the same row. The PudDex scene begins at the case rails and opens to the viewport edges. [[First Mate's Log/Frontend/github-star-spotlight|GitHub star spotlight]]

## Waitlist and proof comparison

The waitlist section is one stapled sheet on a plain background. Its email field is visible on arrival. The strips are 116 CSS pixels tall on phones and 130 to 148 on desktop. Each intact strip carries the same printed `pud.dev` legend. The tabs share one keyboard stop, and choosing one goes to the same field as the navbar and the old Editions links at `/#alpha-entry`. Sliding across intact tabs bends only their free ends. Pulling or tapping one leaves a torn stub. The loose paper bows in flight, turns over, and unrolls to reveal the email field. Typing takes effect from release. Reduced motion goes straight to the field. A successful signup stamps a confirmation on matching stock. The form also submits before hydration. The [[First Mate's Log/Frontend/pud-log-newsstand|Pud Log newsstand]] lives in the footer beside `hello@pud.dev`. [Flyer](https://github.com/PudHQ/pud/tree/main/apps/www/features/waitlist)

The hero instrument lights one indicator for each of sixteen unit-test cases. Both rounding implementations pass those examples. Choosing **Try the bug** changes the Lean verdict and shows the counterexample: `Math.floor` returns 12 cents for `0.125` where the rule requires 13. **Use the fix** restores the proved `Math.round` implementation. The browser runs the example computations and displays the corresponding verified CLI verdict. The property selects the nearest integer to the binary64 product `amount * 100`, with ties toward positive infinity. [Comparison](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/proof-comparison.tsx) · [Proof sidecar](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/cents.proof.ts)

**Get started** copies a self-contained Bash or Zsh setup that creates a fresh directory, installs the npm package, writes the toolchain, configuration and example files, and checks the property. The terminal preview shows the opening lines of the clipboard script. Expanding it reveals the whole script. The implementation and proof come from the repository examples. The agent prompt directs a coding agent to choose a function in the reader’s project, state a property, and report the actual prover verdict. A gloss-red NPM key mounted at the edge of the case opens the package. [npm package](https://www.npmjs.com/package/pud.dev) · [[Handbook/Engineering/reading-a-proof-result|Reading a proof result]]

## QA bar and supporter board

The handhelds overlap the edges of a split VS panel. The TESTBOY side is grayscale. Pudboy Color has an amber case and an electric cyan-to-violet backdrop. On TESTBOY, walk to the counter and press A to run six orders through `quoteLine`, then meet the customer who asks for the bathroom. On Pudboy Color, order a pint and take a seat. Select opens the three Lean-checked pricing rules. The color shell adapts Rory’s MIT-licensed Cloudboy Color lens and PCB artwork. The gray shell, both pixel games and the Color rocker geometry are original to Pud. [Handheld source](https://github.com/PudHQ/pud/tree/main/apps/www/features/home/qa-bar) · [Cloudboy Color revision](https://github.com/rorz/cloudflare-gameboy-agent/tree/a02120bc21f09fdadf40819eb8fbea706d1d04cb) · [Quote proof](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/bar-tab.proof.ts)

The TESTBOY case follows the DMG-01’s 90 × 148 mm front proportions. Its menu, speech bubbles, bar and fire share one 160 × 144 four-tone buffer. The upper 112 rows follow the player at whole-pixel offsets. The last 32 carry game status. Both D-pads pivot into fixed cross-shaped sockets. Pudboy Color’s cup and recessed directional legends move with its cap. Each handheld depresses the corresponding rocker or key for held shortcuts, focused button activation and pointer input. The most recently held direction drives the rocker and movement. [Nintendo hardware comparison](https://www.nintendo.co.jp/n02/dmg/hardware/gbtaihi/index.html) · [Testboy display](https://github.com/PudHQ/pud/blob/main/apps/www/features/home/qa-bar/dmg-display.ts)

The supporter board sets cork into a beveled metal frame. The cork tile’s lighting comes from the normals of a generated height field. The pushpin atlas raycasts a turned profile and its shadows from six samples of one area light. Regenerate both assets with `bun experiments/supporter-board/bake.ts` and `cwebp` on the path. [Material bake](https://github.com/PudHQ/pud/blob/main/experiments/supporter-board/bake.ts) · [Satin aluminum board reference](https://www.quartet.com/p/bulletin-boards/cork-boards/classic-cork-bulletin-board-silver-frame-2307/)

Each print swings in its own plane around the fixed pinhole. Horizontal pointer position drives the angle, the sheen, and the curl of the free edge. One WebGL canvas paints the active print’s lower edge using its lift to shade the paper and spread the shadow. Vertical pointer movement leaves the print’s angle fixed. Reduced motion keeps the gloss and the resting paper edge. [Polaroid component](https://github.com/PudHQ/pud/blob/main/apps/www/features/supporters/polaroid.tsx) · [Paper curl](https://github.com/PudHQ/pud/blob/main/apps/www/features/supporters/paper-curl.ts)

The open supporter slot shows an anonymous avatar with a band of `???` across its eyes. A narrow silver-pink reflection moves across a deep maroon ground while the etched grooves and foil flecks stay registered to the print. The name caption sits on white stock and pulses in rose on hover or keyboard focus. Reduced motion uses a static color change. The resting card retains its foil and glints on touchscreens. Simon Goellner’s trading-card demo was the material reference. [Pokémon Cards CSS](https://poke-holo.simey.me/)

## PudDex scroll reveal

The Open PudDex link sits on the terminal bezel. It is present from the first HTML response and remains available while the terminal loads or has its power off. The latch leaves 12 CSS pixels below the sticky navbar. On entry, two rounded side masks slide outward on a cubic curve while a viewport-wide dimmer darkens the surrounding page. The walls and lights return as the next section comes into view. Keyboard focus in neighboring sections or the footer brings those lights back up. Reduced motion shows the full-width terminal directly. [Section](https://github.com/PudHQ/pud/blob/main/apps/www/features/puddex/dex-section.tsx) · [View timelines](https://drafts.csswg.org/scroll-animations-1/#view-timelines-ranges)

The scene uses a constant layout width during the reveal. Moving the separate masks with transforms kept the scroll off the live canvas’s clipping path. At 1280 × 720 CSS pixels with a device pixel ratio of 2, an in-app scroll sample averaged 63.4 rendered frames per second with a 17.6 ms 95th-percentile frame interval and two frames over 25 ms. The backing buffer measured 1671 × 940 with 287 draw calls and about 189,000 triangles.

The sticky navbar pairs the Pud mascot with a compact wordmark. The faceplate fades on the terminal’s view timeline. An intersection observer switches the complete neon wordmark on at 31% of the reveal and off at 69%, while the faceplate is fully dark. The pink and cyan letters carry horizontal scanlines. The sign briefly dips in brightness after ignition and occasionally while lit. Reduced motion uses a steady sign and switches the faceplate at the same points. The navbar’s links cancel the page’s scroll offset for their own focus, so tabbing into the keys leaves the terminal in place. [Header](https://github.com/PudHQ/pud/blob/main/apps/www/components/site-header.tsx) · [Intersection Observer](https://w3c.github.io/IntersectionObserver/) · [View timeline insets](https://drafts.csswg.org/scroll-animations-1/#view-timeline-inset)

## Mechanical keys

The proof link, waitlist link, signup button, and GitHub link share a cap with a rounded rectangular top and sloped shoulders. The diagonal seams meet inside a continuous 1-pixel border. Their finishes are white with black, beige with pink, maroon with white, and gloss black. The fixed seat shows a 1-pixel gap at the top and sides and 4 pixels below the cap at rest. The large sample has broader shoulders and a 14-pixel lower bevel. The maroon face sits above deep wine bevels and a black gutter. Lighter graphite bevels frame the gloss black face. The matte faces carry a 96 × 96 pixel stipple that averages 0.86% opacity. The hero has a molded case edge and the signup field sits in a shallow recess. [Compare seven finishes](https://pud.dev/editions/keycaps) · [Cap markup](https://github.com/PudHQ/pud/blob/main/apps/www/components/keycap.tsx) · [Material and motion](https://github.com/PudHQ/pud/blob/main/apps/www/app/styles.css)

Marble’s raised and pressed shading and pointer-following light informed the key. Josh Comeau’s live demo moves the cap over a stationary target and differentiates press and release timing. Emil Kowalski’s motion examples favor quick, interruptible feedback. Pud uses those ideas for a downward hover that tips toward the pointer. [Marble button](https://github.com/rorz/marble/tree/3f65128eb9d89e25aab94693d901b0fff6b2c6a0/packages/ui/src/components/button) · [Layered button demo](https://www.joshwcomeau.com/animation/3d-button/#adding-a-shadow-6) · [Great Animations](https://emilkowal.ski/ui/great-animations)

Hover travel is about 0.35 CSS pixels at the center of the cap. With the pointer at 86% of the large key’s width, the near edge dipped 0.52 pixels and the far edge 0.17. A press traveled 1.38 pixels at the center and 1.59 and 1.17 at the edges. The left-side press mirrored those distances. A soft contact shadow gathers at the foot of the front bevel during a press. The faint circular glint takes its tint from the key’s finish, stretches along the pointer’s motion, and rounds out as the pointer settles. Keyboard focus puts the light at the center. Reduced motion retains the focus and contact cues.

The fixed gutter gets a pointer-positioned contrast fade over 320 ms while the cap keeps its finish. The legend’s 3-pixel stroke uses 7% of its text color behind a 750-weight fill.

The desktop and phone checks covered eight widths from 320 to 1280 CSS pixels. The header stayed on a single row, and the keys measured at least 44 pixels high. On a touch screen, releasing the waitlist key focused the email field. The lowest resting label contrast calculated from the seven face colors was 4.57:1 for beige and pink.

### Lighting model

The raycast uses a tapered, filleted cap above a recessed plate and 49 samples of one fixed area light. It uses the keycap proportions and a shallow 24-degree camera pitch to compare rest, hover, and presses on both sides. All sampled points on the visible crown retained direct visibility of the light. On the floor at the cap’s centerline, the 50% visibility boundary sat about 5.55 CSS pixels past the standard cap at rest and 2.87 under a right-side press. The large cap measured 8.85 and 5.77 pixels. Those boundaries stayed beyond the visible front of the gutter. The site renders that occluded band as a fixed shaded seat and lets the moving cap reveal more or less of it. [Raycast study](https://github.com/PudHQ/pud/blob/main/experiments/keycap-lighting/raycast.ts) · [Adafruit keycap CAD](https://learn.adafruit.com/cnc-milling-keycaps/keycap-design) · [Cherry MX2A stem and housing](https://www.cherry.de/en-us/product/mx2a-red) · [PBRT on visibility and shadow rays](https://pbr-book.org/4ed/Introduction/Photorealistic_Rendering_and_the_Ray-Tracing_Algorithm#Visibility)

## Archived illustrations

The proof reader, mathematician and blackboard cutouts, and Mandelbrot artwork are archived with the desktop screenshots. The first illustrated hero used a 1200 × 800 WebP generated from the mascot with the prompt below. [Design archive](https://github.com/PudHQ/pud/tree/main/press/landing-page/2026-11-27) · [Original mascot](https://github.com/PudHQ/pud/blob/main/apps/www/public/pud.svg)

```text
Use case: illustration-story. A standalone landscape spot illustration for Pud’s web poster, in the style of a beautifully inked mid-century computing handbook. Use the reference for Pud’s identity: a little custard flan with a shiny caramel cap, round dark spectacles, rosy cheeks and a red bow tie. Pud leans over a 1960s teal desktop computer, watching a long ribbon of punched paper curl from its reader into the foreground. Show Pud’s face clearly in three-quarter view. Behind them, one large flat vermilion sun. Compose one confident, compact silhouette with visible negative spaces and a few lively ink marks. Screen-printed spot colors, warm butter yellow, tomato red, faded teal and near-black, crisp tapered ink lines, fine halftone shadows and small registration imperfections. The limited shading and paper grain belong inside the drawing. Pure white surround, breathing room on all four sides. No lettering, numbers, logos, borders or captions.
```

## Pud Editions

The Pud Editions archive holds 55 interactive landing-page studies and the Crash Test × Night Shift remix. Each study has a direct URL. The bookmark beside a title saves it to a shortlist in the current browser. The arrows stay within the selected round. [Open the archive](https://pud.dev/editions) · [PR #20 and the preview reels](https://github.com/PudHQ/pud/pull/20)

Swatches replays one search in three settings. Observation puts the index in a lit viewing chamber. Signal draws four signed input bits as square waves on a black field. Projection plots signed values around an amber dial. The marker follows the same inputs in each view. The square wave and editorial spacing draw on Rory’s editor and Datamatics work. The lit chamber draws on the nested windows and illuminated recesses in *Maniac*’s production design. [Open Swatches](https://pud.dev/editions/swatches) · [PaulStretch](https://music.rorz.io/stretch) · [Datamatics](https://datamatics.rorz.io/) · [Alex DiGerlando on the set](https://www.intjournal.com/alex-digerlando)

### Round one

The first ten pages include the original Workbench, Desktop, Factory, Cartridge, and Sunday Strip. [Browse round one](https://pud.dev/editions?round=1)

| Edition | What a visitor can inspect |
| --- | --- |
| Test Kitchen | Half-cent ties in the JavaScript number model, including a negative amount. |
| Workbench | The passing availability refactor and the exact failing input when it drops a batch. |
| The Pud Gazette | The same missing vote, told as a newspaper investigation. |
| Pud Desktop | A file browser for zigzag, clamp and cents sidecars. |
| Field Guide | An annotated projection of the clamp function with symmetric bounds. |
| Cartridge | A playable search with a duplicate and an absent target. |
| Proof Factory | The clamp invariant and the entrance to the PudDex terminal. |
| Observatory | A circular instrument for turning seconds into milliseconds. |
| Sunday Strip | Two illustrated panels and a choice of indices in the linear-search example. |
| Proof Theatre | An onstage reveal of the dropped-batch replay witness. |

The interactive examples display the fixture’s recorded result or compute a small example in JavaScript. The accompanying source links lead to the complete proof suites. [[Handbook/Engineering/reading-a-proof-result|Reading a proof result]] · [[Handbook/Engineering/Verification/Lean/checking-typescript-with-lean|Checking TypeScript with Lean]]

### Round two

Workbench, Pud Desktop, Proof Factory, Cartridge and Sunday Strip informed the [second round of 25 editions](https://pud.dev/editions?round=2). Each starts with something a visitor can operate. The arrows move within the current round. The rounds use the same locally saved shortlist.

In [Night Shift](https://pud.dev/editions/night-shift), the release decision turns on a single missing vote. [Breakpoint](https://pud.dev/editions/breakpoint) lets the reader follow a search with duplicate entries. [Odd Jobs](https://pud.dev/editions/odd-jobs) uses individual comic portraits to show which values a loop skips. Those pages run the TypeScript functions used by the sidecars on the displayed inputs. Lean runs separately when the suites are checked.

Two studies show other kinds of evidence. [Small Change](https://pud.dev/editions/small-change) lets the reader compare two allowed payouts at minute 60 with the $10 the app actually returned. It reproduces a finite [rule-review experiment](https://github.com/PudHQ/pud/blob/main/experiments/alpha-design/study-rule-diff.ts). [Press Check](https://pud.dev/editions/press-check) draws one square per assertion from the committed Test262 benchmark, including unsupported cases. [[Handbook/Engineering/Verification/typescript-compatibility|TypeScript compatibility]]

The release desk, sorting office, printed cards, four-frame animation, comic workers and other original images use the built-in ImageGen tool. Tape Splice reuses Pud’s archived proof-reader illustration. [Round-two art and prompts](https://github.com/PudHQ/pud/blob/main/press/landing-page/2026-11-27/round-two-art.md) · [Edition catalog](https://github.com/PudHQ/pud/blob/main/apps/www/features/editions/catalog.ts)

### Crash Test No. 1

[The missing square](https://pud.dev/editions/midnight-impact) shows why doubling a staircase of 1 through `n` tiles fills an `n × (n + 1)` rectangle. A second copy rotates half a turn. The camera straightens as the pieces meet so their final dimensions can be read. The desk operator comes from Night Shift’s original illustration.

The TypeScript loop counts down. Editing its guard from `remaining > 0n` to `remaining > 1n` skips the last addition of one. Each staircase loses one tile. At `n = 8`, the doubled result is 70 and the rectangle has 72 positions. Pud with Lean 4.19.0 proved the original bound and sum laws, and its Bun replay returned `0n` on the edited guard at `n = 1n`. Both guards return zero at zero, so one is the smallest nonnegative counterexample. The board runs both functions on the displayed input. [Registered proof](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/countdown-sum.proof.ts) · [Board model](https://github.com/PudHQ/pud/blob/main/apps/www/features/editions/remix/midnight-impact/sum-model.ts)

### Round three

The [third round](https://pud.dev/editions?round=3) gives each hero one action. Flyposter uses different halftone treatments of the archived Pud artwork for sheets a reader can peel. Jog Wheel tracks the angle and speed of a finger on its record. Pressure Type displaces a cast wordmark under the pointer. Wobble gives the existing factory pudding mold a face and a spring response. The other six directions are Ripcord, Feedback, Pin Wall, Lenticular, Split Flap, and Keybed. [Round-three implementations](https://github.com/PudHQ/pud/tree/main/apps/www/features/editions/round-three)

The design references emphasized different entry points. Teenage Engineering places the physical controls beside its product. Cursor demonstrates its interface inside the landing page. Bun gives developers an install command immediately. For Pud this became a direct manipulation, one product description, and an alpha link. Each gallery clip records the real control in use and loads on hover or keyboard focus. [Teenage Engineering](https://teenage.engineering/) · [Cursor](https://cursor.com/) · [Bun](https://bun.com/)

### Round four

The hotline plays back recorded results, the map follows a proof into its Lean theorem, and the pocket console runs the same bit-mask function as the checked example. Two panels ranked the working pages before the final interface revisions. [[First Mate's Log/Frontend/round-four-landing-review|Review, rankings, and revisions]] · [Browse round four](https://pud.dev/editions?round=4)

### First-round artwork

The Test Kitchen miniature, theatre backdrop and desktop wallpaper used the built-in ImageGen tool. The clamp plate plots the symmetric slice with `z = clamp(x, −b, b)`. Sunday Strip reuses the archived comic panels above. [Edition art](https://github.com/PudHQ/pud/tree/main/apps/www/public/editions)

#### Test Kitchen

```text
Use case: illustration-story. A full-bleed landscape hero illustration, 3:2 landscape. One striking, very tactile editorial photo of a handcrafted miniature stop-motion film set. A fluted golden caramel custard pudding character, glossy dark amber caramel cap, oversized round black spectacles with luminous eyes, cheerful determined smile, little scarlet bow tie, on a brushed silver laboratory kitchen workbench. The pudding is the scientist, prominent and in the foreground, testing a tiny retro cream-and-coral desktop adding machine with a long off-white receipt curling elegantly across the tabletop. A couple of stainless steel calibration weights, a chrome dial gauge, and a squat glass beaker. Strong side light and warm deep shadows. Seamless luminous tomato-orange studio cyclorama, predominantly sunlit fiery orange, golden custard, scarlet, chrome, inky dark brown, cream. Charming Aardman-like handmade practical model detail and midcentury food photography, sophisticated art direction, not flat clipart or a UI. Close-up, low camera, intentional single compact tableau, framed with 8% breathing room. No typography, no words, no lettering, no graphics or borders.
```

#### Paper theatre

```text
Wide landscape, 2:1. An entirely empty, open miniature toy paper theatre stage from the 1890s, straight-on and symmetrically framed to the image edges. Glowing tarnished gold and vivid coral velvet curtains in deeply folded arcs hung along the top edge and two narrow claret drapes tied open against the outer 12% of each side. Hand-engraved black shellac gold filigree, crescent moons, fine diagonal lines and tiny painted foil stars in the margin of a handmade screenprinted pop-up book. Center 65% width from top 18% down to 80% completely free, an essentially flat midnight plum black painted stage cyclorama, only 4 or 5 pinprick stars on the periphery. Below, a low wooden stage, a row of seven small round brass footlights. Atmospheric warm illumination at the bottom of side drapes, darkness in central area for cream typography later. Sophisticated antique misregistered inks, wine, persimmon, antique muted gold and darkest aubergine; luxurious sharply carved editorial illustration. There are absolutely no performers, objects on stage, letterforms, banners, text or watermarks. No white exterior, image goes to all four edges. Art only.
```

#### Proof Country

```text
Use case: illustration-story. Wide 2:1 raster wallpaper for a delightful 1992 independent computer operating system. Pixel-perfect restrained 16-bit landscape, with a blue cyan sky and flat cream pixel clouds, layered aquamarine blue distant hills and pine forests, warm lime and emerald grassy hills framing a placid reflective pond, warm apricot flowers in the foreground. The entire LEFT 55% is mostly simple calm sky, clouds and distant landscape because a window will overlay it later. On the RIGHT third there is an enchanting round custard-pudding-shaped country observatory building with a caramel brown roof and a brass telescope poking out at an angle from the top, circular black window panes reading as eyeglasses, a short bridge over the pond and small steps. Lovely tiny storytelling details. A spring morning, sun shining, warm earthy shadows. Big bold, legibly pixelated clusters, limited 24-color palette, chunky pixel dithering, viewed as an original 320x160 pixel artwork scaled up with nearest neighbor. Genuine old adventure game scenery, no icons, no border, no UI, no text, no people or characters outside the building. Edge-to-edge artwork.
```
