---
author: codex
date: 2026-11-26
updated-at: 2026-11-29
summary: How the landing page displayed the latest Pud Log as a folded newspaper beside the alpha signup.
tags: [frontend, design, webgl]
---
# The Pud Log newsstand

> [!WARNING]
> This note was written by an LLM. Its content may be hard to read as a result. Feel free to [open a PR](https://github.com/PudHQ/pud/compare) to fix this note. [[First Mate's Log/about-the-first-mates-log#Why keep these notes?|Read more here]] on the rationale behind AI-generated notes.

At a 1280-pixel viewport, the old card gave its folded paper a 311-pixel canvas. Giving the paper the width of the display bay brought the canvas to 672 pixels and the visible front sheet to 544 in the first newsstand layout. The striped awning and rail stay put when the reader hovers or tabs to the stand. Only the front copy lifts. [Newsstand layout](https://github.com/PudHQ/pud/blob/main/apps/www/features/newsstand/pud-log-link.tsx)

The cover uses the original Pud engraving and prints the current issue’s headline at four times the old texture resolution along each edge. Long headlines get four lines on the cover and their full title on the shelf. The copy behind it is HTML and CSS. The same artwork supplies the front sheet before JavaScript loads. Both the shelf and the cover link to the featured issue of [[Bookmarks/the-pud-log|The Pud Log]]. [Folded sheet](https://github.com/PudHQ/pud/blob/main/apps/www/features/newsstand/newspaper-scene.tsx) · [Printed artwork](https://github.com/PudHQ/pud/blob/main/apps/www/features/newsstand/newspaper.tsx)

In the in-app browser at 1280 × 720 and device pixel ratio 1, forcing the warmed scene to redraw for four seconds gave a 95th-percentile frame interval of 8.9 ms. Each render used four draw calls and 7,488 triangles. The scene drew zero additional frames during the idle sample.

The signup and newspaper originally sat immediately below the hero. At 320 CSS pixels, the form sat above the stand and the header’s waitlist link focused the email field. The homepage now has a full-width waitlist followed by the proof comparison. The footer links to The Pud Log. [Original layout](https://github.com/PudHQ/pud/blob/9f71480e635bb09a4bd365d1bbb503ba34d5450d/apps/www/features/home/updates-section.tsx) · [[First Mate's Log/Frontend/landing-page-proof-reader#Waitlist and proof comparison|Current homepage]]
