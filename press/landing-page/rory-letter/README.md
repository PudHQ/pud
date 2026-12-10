# Printing Rory’s letter

The portrait uses the [same public GitHub avatar](https://avatars.githubusercontent.com/u/1853310?s=460&v=4) as Pud’s [supporter board](../../../apps/www/features/supporters/roster.ts) for [@rorz](https://github.com/rorz). The archived source is `rorz-avatar.png`, SHA-256 `3fc029a754d13ef766e67bb6aff389e504a1c0b579c7aa25ffa4a2005ecf150b`. PudDex’s smaller author icon depicts the Pud character.

Run `bun press/landing-page/rory-letter/print.ts` from the checkout with Bun, ImageMagick 7 with WebP support and librsvg’s `rsvg-convert`. The script writes two transparent WebPs to [the letter’s public assets](../../../apps/www/public/rory-letter). Pass `--signoff` or `--ring` to rebuild only one. It uses fixed seeds and requires no network.

- **Sign-off.** The [single 1088 × 360 impression](../../../apps/www/public/rory-letter/rory-signoff-carbon.webp) is 160 carriage stops wide. The input plate contains Rory’s photograph at the left and the [handwriting master](r-mcmeekin.svg) at the right. The original pen’s heavier downstrokes and dry turns supply the handwriting tones. One sweep samples both sources with the same nine pins, row registration, ink and paper diffusion. The two never resize independently on the page.
- **Cup ring.** The 768 × 768 plate uses one radius. The receding edge, broken contact, pooling and a few drops account for variations around that circle. The square plate stays square on the sheet.

## Paper and ruling

Run `bun press/landing-page/rory-letter/stock.ts` to reproduce the two stock assets. Short, bent fibres wrap across both edges of a 192-pixel tile. The separate edge mask breaks the last pixel of the sheet.

Run `bun press/landing-page/rory-letter/impressions.ts` for the binder punches. Each of the three small punches leaves a different compressed edge and a few raised fibres. The same contour cuts the paper and its ruling and registers the light on its lip. All three centres are transparent. At the default text size the openings are about 14 CSS pixels across on a phone and 20 on a full sheet.

Run `bun press/landing-page/rory-letter/type-ribbon.ts` to print the 41-column, seven-line ribbon. Each cell lands at a slightly different angle and pressure. The stylesheet registers it to the font’s character advance and each paragraph’s line pitch. Text remains selectable and forced colors use solid system ink.

The note uses Alan Dague-Greene’s [Courier Prime](https://quoteunquoteapps.com/courierprime/). The unmodified Latin regular and bold WOFF2 files came from [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/courier-prime/v/5.3.1) and ship with their [Open Font License](../../../apps/www/public/rory-letter/type/OFL.txt). Both upright cuts have a 1,228-unit character advance in a 2,048-unit em. The letter uses genuine 700 throughout. The regular cut is available for secondary print.

For rule pitch `G` and body font size `F`, 80% ascent and 20% descent put the baseline `G/2 + 0.30F` below each line box’s top. The centre of the blue ink sits another 2.4 CSS pixels down. At the default text size that gives a 23.95 px rule position for 18.5 px type on a 32 px pitch on phones, or 28.15 px for 22.5 px type on a 38 px pitch on desktop. The heading advances two rules per line and each paragraph leaves a blank rule. [Letter styles](../../../apps/www/features/home/rory-letter.module.css)

## The agent hatch

The [yellow mechanical key](../../../apps/www/features/home/agent-hatch.tsx) opens a metal shutter. [Pud Smith](agent-smith.md) is printed against the dark recess. His bob acknowledges a confirmed copy. The [moving shadow in Janarthan C’s paper interaction](https://dribbble.com/shots/25425555--CTA-Interaction-Shadows-Light-and-Action) was a reference for making the depth behind the cover readable.

The earlier washi prototype is archived with its lettering plate. Run `bun press/landing-page/rory-letter/washi.ts` to reprint it in this directory.
