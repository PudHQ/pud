import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KeycapLink } from "../components/keycap";
import { WebLink } from "../components/web-link";

test("links and physical keycaps classify data-supplied destinations before hydration", () => {
  for (const view of [WebLink, KeycapLink]) {
    const render = (href: string) => renderToStaticMarkup(createElement(view, { href, children: "Contact" }));
    const mail = render("mailto:hi%2Balpha@pud.dev?subject=News");
    expect(mail).toContain("<button"); expect(mail).toContain('type="button"');
    expect(mail).toContain('data-copy-email="hi+alpha@pud.dev"');
    expect(mail).not.toContain("mailto:"); expect(mail).not.toContain("<a ");
    const bad = render("mailto:not-a-mailbox");
    expect(bad).not.toContain("<a "); expect(bad).not.toContain("<button"); expect(bad).toContain("Contact");
    const outgoing = render("https://dex.pud.dev/links/");
    expect(outgoing).toContain('target="_blank" rel="noopener noreferrer"');
    const self = render("https://pud.dev/get-started?q=1#install");
    expect(self).toContain('href="/get-started?q=1#install"'); expect(self).not.toContain("target=");
  }
});
