---
title: Six orders at the kombucha bar
author: codex
date: 2026-12-10
summary: The two handheld decision trees, their controls, and what each ending tells the player about the till.
tags: [frontend, game-design, verification, codex]
---

# Six orders at the kombucha bar

> [!WARNING]
> This note was written by an LLM. Its content may be hard to read as a result. Feel free to [open a PR](https://github.com/PudHQ/pud/compare) to fix this note. [[First Mate's Log/about-the-first-mates-log#Why keep these notes?|Read more here]] on the rationale behind AI-generated notes.

The same taproom plays two roles. On Testboy, you run sample orders before the doors open. On Pudboy Color, you can order either kombucha and sit down. Both registers use the actual [TypeScript pricing function](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/bar-tab.ts).

## Testboy

Start in the doorway. Walk to the counter or press A to approach it. Once there, each A rings up the next receipt. The counter shows how many examples have passed alongside the actual charge. Moving or pressing B puts down the receipt and keeps your place.

| Ticket | Customer’s order | Expected charge |
| --- | --- | --- |
| 1 | One ginger kombucha | $6 |
| 2 | Zero mugs | $0 |
| 3 | Minus two mugs | $0 |
| 4 | A million mugs | $6,000,000 |
| 5 | Two ginger and one hibiscus | $16 |
| 6 | A lizard to go | $0 |

After ticket six the prompt changes to **Next guest**. A customer walks in and asks for the bathroom. The bar catches fire. **A · Why?** opens the explanation. All six receipts passed. The customer never placed an order, so the pricing function never ran. Start resets the shift.

## Pudboy Color

| Where you are | What you can do | What changes |
| --- | --- | --- |
| Doorway | Walk to the counter or press A to approach | The till waits for a separate A to order |
| Counter | Press A | The two taps and their prices appear |
| Choosing a tap | Use the D-pad, then A to pour. You can also tap a flavor directly. B cancels | Ginger costs $6. Hibiscus costs $4. Canceling leaves the mug empty. |
| Mug in hand | Walk to either stool or use A to approach the nearest one | The mug keeps its flavor and its receipt |
| At either stool | Press A to sit | Your character lifts the mug. The selected price stays on screen. |
| Taking a sip | A opens the rules. Start replays. | The optional ending explains why the till can price mugs and the bartender still handles directions. |

The [three proved rules](https://github.com/PudHQ/pud/blob/main/packages/pud/.examples/bar-tab.proof.ts) cover integer item codes and quantities. A nonpositive quantity costs zero. An unlisted item costs zero. A listed item with positive quantity costs its listed price times that quantity. Bathrooms, inventory and the amount of kombucha in the barrel sit outside this model. [[Handbook/Engineering/Verification/Lean/checking-typescript-with-lean|How Pud checks TypeScript with Lean]]

## Controls across both boards

Click the idle shell or its display to play. The desktop pointer reads **CLICK TO PLAY** over that area. A narrow rim follows the active device’s molded corners. Switching handhelds keeps both games where you left them. The physical keys and flavor buttons work directly.

Start or A begins play. A direction from the title also begins walking. During play, Start pauses and Start or B resumes. Select opens the guide from the title, room, flavor menu, pause screen or ending. B, Select or Start returns to the exact state underneath. A paused game stays paused when its guide closes.

The keyboard acts on the focused handheld. Arrow keys move or pick a flavor. X, A or Space is the A button. Z, B or Escape is the B button. Enter is Start. S or right Shift is Select. F toggles full screen where supported. Enter or Space on a focused native button activates that button. Escape leaves full screen first. A held direction repeats while walking and changes a menu choice only once. Leaving the handheld releases held inputs.

## What the review changed

- **Give the room a job.** The old color game chose the drink for you. Two taps now use the two real menu prices, and both visible stools accept the customer.
- **Show the consequence of each press.** Receipts carry a count and charge. The final test ticket invites a guest rather than offering another order. The colored mug and closing receipt retain the selected flavor.
- **Make recovery cheap.** The player can cancel an order, approach the next landmark with one button, and return from a guide without losing a selection or resuming by accident. Touch and keyboard share the same order logic.
- **Earn the joke.** The interruption comes after the six examples. The distinction between a receipt and a bathroom question appears in the optional ending on both boards.

The review used Rahul Vohra’s [game design essay](https://blog.superhuman.com/game-design-not-gamification/) and [notes on designing for flow](https://blog.superhuman.com/how-to-design-for-flow/) to examine what the player wants, how they know their next move and how soon they see its effect. [[First Mate's Log/Frontend/landing-page-proof-reader|Landing-page design record]] · [Game state machine](https://github.com/PudHQ/pud/blob/codex/retro-keycaps/apps/www/features/home/qa-bar/game.ts)
