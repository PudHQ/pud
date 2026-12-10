# Pud landing site

The public landing page at `pud.dev` uses Vinext for server rendering and stores alpha signups in Cloudflare D1.

## Development

Follow the [workspace setup](../../README.md#workspace) and run `bun run dev:www` from the root. The [editions gallery](http://localhost:4901/editions) opens on ten illustrated, interactive proof exhibits. [The previous collection](http://localhost:4901/editions?round=3) holds the ten tactile hero studies. The other rounds have their own collection links. Every edition has a direct URL. The arrows stay within the selected round, and all rounds share a local shortlist. [Swatches](http://localhost:4901/editions/swatches) replays the same search across three visual studies.

The dev server applies local D1 migrations on startup. The form saves one entry per email address in the `alpha_signups` table. Run `bun run alpha:list` from the root to read the local list.

## Source layout

The [home page](app/page.tsx) opens with a [full-width proof tower](features/home/hero.tsx) at least 80% of the small viewport height. Grey test cartridges carry 256 illustrative function signatures. **Proofs** switches to slower, mixed-height glass blocks engraved with real properties. Both modes have a still for readers without WebGL. See the [motion study](<../dex/content/First Mate's Log/Frontend/proof-tower-motion.md>) for the renderer and the scope of the proofs.

**Read the letter** is the desktop hero’s only link. It leads to [Rory’s letter](features/home/rory-letter.tsx). A red tack holds the ruled stock at its top center. Its lower edge slips under the waitlist. The circular coffee impression meets the title at the upper right. The type varies with ribbon pressure. The portrait and signature are printed in matching carbon ink. See the [print recipes](../../press/landing-page/rory-letter/README.md).

The yellow **Too Lazy?** key beside the letter opens a shutter and copies the coding-agent prompt in one press. Pud Smith nods on a successful write. A blocked clipboard exposes the prompt for manual copying. [Hatch](features/home/agent-hatch.tsx) · [Mascot reference](../../press/landing-page/rory-letter/agent-smith.md)

Below 48rem the homepage has the Pud masthead, an animated headline, mechanical GitHub and npm keys in **Learn More**, the signed letter and a short desktop-edition note. Both layouts use the same headline and letter. The phone edition omits the interactive instruments and requests neither tower poster. Reduced motion shows the settled headline. The full manual remains available by URL.

The footer’s **Get started** link opens the [standalone walkthrough](app/get-started/page.tsx) at `/get-started`. [Terminal and Coding agent](features/home/getting-started.tsx) share the same page. The install, proof and check steps still include the inspectable Bash/Zsh script. The yellow key uses the [same prompt](features/home/cents-example.ts) and [public authoring guide](https://github.com/PudHQ/pud/blob/main/packages/pud/guide.md).

The [tear-off waitlist](features/waitlist/waitlist-flyer.tsx), [kombucha handhelds](<../dex/content/First Mate's Log/Frontend/kombucha-handhelds.md>), PudDex terminal and [supporter board](features/supporters/supporter-section.tsx) follow the letter. A [CLICK TO PLAY cursor](public/qa-bar/click-to-play.svg) marks the handhelds’ idle cases. Clicking selects one, lights its fitted outline and preserves the other session. The board’s invitation pins to the cork’s top-right corner independently of the photo grid. Each [section entrance](features/home/section-entrances.tsx) observes the lettering as it enters view. Controls stay live and reduced motion keeps the print still.

WWW and PudDex use the [shared navigation package](../../packages/navigation/src/links.ts) for external links and email contact buttons. A successful copy announces the exact address. If the clipboard is unavailable, the address is selected for manual copying. See the [link guide](../../skills/design/web-links/SKILL.md).

The page grid has an outer rail for case edges and an inner rail for content. Put the case on `home-case` and its inner container on `home-inner`. [Shared styles](app/styles.css)

- [Components](components) holds site navigation and the scene primitives shared by the terminal and newspaper.
- [Features](features) holds the home sections, GitHub spotlight, PudDex terminal, newsstand, waitlist and [supporter roll](../dex/content/Handbook/Engineering/supporter-roll.md). The Dex scene groups the factory and office models separately.
- [Library](lib) holds analytics and site addresses. The local terminal and proof walkthrough use PudDex on port 4902.

## First paint and proof-tower artwork

The server picks a paired seed and playhead from [the openings](features/home/proof-tower/opening.ts). Each opening has a test still and a proof still. The browser starts the live renderer with those same inputs. Reduced motion and WebGL loss use the stills. If the scene or its source artwork changes, regenerate them before merging.

1. With the local site running, execute the following in its developer console. It renders both views of every opening in WebGL and downloads one JSON file.
   ```js
   await (await import("/features/home/proof-tower/posters.ts")).downloadOpenings();
   ```
2. From the repository root, run `bun run stills:install ~/Downloads/pud-tower-frames.json`. Commit the resulting WebPs and manifest together. The test suite checks their content hashes and a fingerprint of the renderer, inputs and glyphs.
3. `bun run stills:check` verifies them without a browser.

To compare glass stocks, call `glassContactSheet()` from the same development module. It renders three heights under the same lights for each of four refractive indices and returns a JPEG data URL.

The [input register](features/home/proof-tower/register.ts) advances each test display at 17–24 samples per second. On a fault it holds the incoming tuple while the pilots flash and the spring releases. The side sticker retains the function’s parameter types. The [illustrated sleeves](../../press/landing-page/cartridge-labels/README.md) are archived outside the public assets.

## Mechanical keys

Use `KeycapLink` for destinations and `KeycapButton` for actions. Both take a `variant`, an optional `size="large"`, and native link or button props. Buttons default to `type="button"`. Use `type="submit"` in a form.

```tsx
import { KeycapButton, KeycapLink } from "@/components/keycap";

<KeycapLink href="/#alpha-entry" variant="beige-pink">Join waitlist</KeycapLink>
<KeycapButton variant="white">Copy command</KeycapButton>
```

Compare finishes in the [keycap tray](http://localhost:4901/editions/keycaps). The `pink` finish puts white lettering with a dark edge on pink enamel. The hero’s ivory and pink radios sit in a night-gray recess. A three-pixel rail runs under both keys at the hero’s lower edge. The Proofs radio uses the pink finish and the GitHub key’s sheen. One reflection crosses on hover or keyboard focus. Its lamp glows while checked, and the cap stays level. The standard key is at least 46 pixels tall. The large key starts at 80 pixels with a 14-pixel lower bevel. Both sit above a 4-pixel gutter. On pointer-tilting keys, the nearest rim gains contrast over 320 ms and a press moves the cap down 1.38 pixels at its center. Reduced motion retains the focus and contact cues.

Use `face.className` for face padding and `face.contentClassName` for label layout. The GitHub key uses `capRef` to rattle the whole cap, `face.overlay` for the lightning inside it, and `accessory` for the halo and speech. [Keycap](components/keycap.tsx) · [Finishes](components/keycap-variants.ts) · [Styles](app/styles.css)

The terminal uses the `electric` finish for Open PudDex. Its 3-pixel lower bevel keeps the face shallow, and the cyan rim brightens on hover and keyboard focus. [PudDex section](features/puddex/dex-section.tsx)

Run `bun experiments/keycap-lighting/raycast.ts` from the repository root to render both sizes under a fixed area light. It writes the comparison to `/tmp/pud-keycap-lighting.png`. [Lighting study](../../experiments/keycap-lighting/raycast.ts)

## Release

For the first production release, use the existing `pud-alpha` database or create it with `bun run --cwd apps/www cf d1 create --name pud-alpha`. Apply migrations with `bun run --cwd apps/www cf d1 migrations apply <database-uuid>`, then run `bun run deploy:www` from the root. Apply new migrations the same way on later releases.

Open `pud-alpha` in the D1 dashboard and browse the `alpha_signups` table in Studio to see the production list. [Cloudflare D1 dashboard](https://dash.cloudflare.com/?to=/:account/workers/d1)
