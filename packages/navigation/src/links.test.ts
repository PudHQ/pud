import { expect, test } from "bun:test";
import { addressFromMailto, copyAddressAttributes, dexOrigin, linkAttributes, wwwOrigin } from "./links";

test("each app's exact HTTP origin determines new-tab behavior, including scheme and port", () => {
  const external = { target: "_blank", rel: "noopener noreferrer" };
  for (const href of [dexOrigin, "//dex.pud.dev/same-site", "https://pud.dev:8443/alt", "http://pud.dev/", "https://pud.dev.example.org"]) {
    expect(linkAttributes(href, wwwOrigin)).toEqual(external);
  }
  expect(linkAttributes(wwwOrigin, dexOrigin)).toEqual(external);
  expect(linkAttributes(new URL(wwwOrigin), dexOrigin)).toEqual(external);
  expect(linkAttributes("https://pud.dev:443/a?q=one#beta", wwwOrigin)).toEqual({ href: "/a?q=one#beta" });
  expect(linkAttributes("//dex.pud.dev/notes/", dexOrigin)).toEqual({ href: "/notes/" });
  // A double slash in a same-origin path must never turn it into a hostname.
  expect(new URL(linkAttributes(dexOrigin + "//outside.test", dexOrigin).href!, dexOrigin).origin).toBe(dexOrigin);
  for (const href of ["#roster", "/get-started", "?page=2", "../images/one.png", "data:text/plain;base64,QQ==", "tel:123", undefined]) {
    expect(linkAttributes(href, wwwOrigin)).toEqual({});
  }
});

test("copy text comes from mailto recipients alone and visible link copy remains in its accessible name", () => {
  expect(addressFromMailto("MAILTO:Sam%2Bhello%40example.org?subject=Hello&body=two")).toBe("Sam+hello@example.org");
  expect(addressFromMailto("mailto:a@example.org,b@example.org?cc=x@y.dev")).toBe("a@example.org, b@example.org");
  expect(addressFromMailto("mailto:?to=another%40example.org")).toBe("another@example.org");
  for (const href of ["mailto:%ZZ@example.org", "mailto:not-an-address", "mailto:rory@.", "mailto:<hi@example.org>", "mailto:", "https://example.org"]) {
    expect(addressFromMailto(href)).toBeUndefined();
  }
  expect(copyAddressAttributes("hi@pud.dev", "email me")["aria-label"]).toContain("email me");
});
