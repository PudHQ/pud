---
name: web-links
description: Apply Pud’s navigation and email-copy conventions when adding links or contact controls to the website or PudDex, including links generated from Markdown.
---

# Web links and email

Open every off-site HTTP or HTTPS destination in a new tab with `target="_blank"` and `rel="noopener noreferrer"`. This includes linked images, keycaps, cards, citations and links generated from content. Keep same-site routes and fragment links in the current tab. Navigating between pud.dev and dex.pud.dev crosses origins.

Use a real button for every email contact action. Activation by click, touch, Enter or Space copies the address alone. Never render a `mailto:` link or launch a mail client. After a successful write, show a visible, politely announced toast with the exact address followed by a space and lowercase `copied`, for example `hello@pud.dev copied`. If copying fails, offer the actual address for manual selection. Keep the success message exclusive to a confirmed write.

Use the existing [WWW component](../../../apps/www/components/web-link.tsx) or [PudDex component](../../../apps/dex/src/components/web-link.astro) for destinations. Both share the [origin and contact rules](../../../packages/navigation/src/links.ts). For CMS or Markdown output, apply the same rules during rendering so the initial HTML already behaves correctly.

Check the rendered links as well as their source. Exercise one external link, one internal link, and both the successful and denied clipboard paths when changing the shared behavior. The [WWW rendering tests](../../../apps/www/test/web-links.test.ts) and [PudDex rendering tests](../../../apps/dex/test/web-link.test.ts) include linked artwork and copy controls.
