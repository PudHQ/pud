# Pud landing site

The public landing page at `pud.dev` uses Vinext for server rendering and stores alpha signups in Cloudflare D1.

## Development

Follow the [workspace setup](../../README.md#workspace) and run `bun run dev:www` from the root. The [editions gallery](http://localhost:4901/editions) opens on ten illustrated, interactive proof exhibits. [The previous collection](http://localhost:4901/editions?round=3) holds the ten tactile hero studies. The other rounds have their own collection links. Every edition has a direct URL. The arrows stay within the selected round, and all rounds share a local shortlist. [Swatches](http://localhost:4901/editions/swatches) replays the same search across three visual studies.

The dev server applies local D1 migrations on startup. The form saves one entry per email address in the `alpha_signups` table. Run `bun run alpha:list` from the root to read the local list.

## Source layout

[The home route](app/page.tsx) opens with an animated [test and proof comparison](features/home/proof-comparison.tsx). The [human and agent quickstarts](features/home/getting-started.tsx), [tear-off waitlist flyer](features/waitlist/waitlist-flyer.tsx), and [two playable handhelds](features/home/qa-bar/section.tsx) follow before the PudDex terminal. The home grid shares an outer rail for case edges and an inner rail for content. Put the case on `home-case` and its inner container on `home-inner`. [Shared styles](app/styles.css)

- [Components](components) holds site navigation and the scene primitives shared by the terminal and newspaper.
- [Features](features) holds the home sections, GitHub spotlight, PudDex terminal, newsstand, waitlist and [supporter roll](../dex/content/Handbook/Engineering/supporter-roll.md). The Dex scene groups the factory and office models separately.
- [Library](lib) holds analytics and site addresses. The local terminal and proof walkthrough use PudDex on port 4902.

## Mechanical keys

Use `KeycapLink` for destinations and `KeycapButton` for actions. Both take a `variant`, an optional `size="large"`, and native link or button props. Buttons default to `type="button"`. Use `type="submit"` in a form.

```tsx
import { KeycapButton, KeycapLink } from "@/components/keycap";

<KeycapLink href="/#waitlist" variant="beige-pink">Join waitlist</KeycapLink>
<KeycapButton type="submit" variant="maroon">Notify me</KeycapButton>
```

Compare ivory, white, beige and pink, maroon, cyan, vermilion, and gloss black in the [keycap tray](http://localhost:4901/editions/keycaps). The standard key is at least 46 pixels tall. The large key starts at 80 pixels and uses a 14-pixel lower bevel. Both sit above a 4-pixel gutter. Hover dips toward the pointer and brings up the rim contrast nearest it over 320 ms. A press narrows the gutter as the cap travels 1.38 pixels at its center, with a soft contact shadow at the foot of the front bevel. The faint, finish-tinted glint stretches briefly along the pointer’s path. The 3-pixel legend stroke takes its color from the text at 7% opacity and sits behind the fill. Reduced motion keeps the focus and contact cues.

Use `face.className` for face padding and `face.contentClassName` for label layout. The GitHub key uses `capRef` to rattle the whole cap, `face.overlay` for the lightning inside it, and `accessory` for the halo and speech. [Keycap](components/keycap.tsx) · [Finishes](components/keycap-variants.ts) · [Styles](app/styles.css)

Run `bun experiments/keycap-lighting/raycast.ts` from the repository root to render both sizes under a fixed area light. It writes the comparison to `/tmp/pud-keycap-lighting.png`. [Lighting study](../../experiments/keycap-lighting/raycast.ts)

## Release

For the first production release, use the existing `pud-alpha` database or create it with `bun run --cwd apps/www cf d1 create --name pud-alpha`. Apply migrations with `bun run --cwd apps/www cf d1 migrations apply <database-uuid>`, then run `bun run deploy:www` from the root. Apply new migrations the same way on later releases.

Open `pud-alpha` in the D1 dashboard and browse the `alpha_signups` table in Studio to see the production list. [Cloudflare D1 dashboard](https://dash.cloudflare.com/?to=/:account/workers/d1)
