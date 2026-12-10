import { dexOrigin, linkAttributes, wwwOrigin } from "@pud/navigation";
import { createHash } from "node:crypto";

export const pudHome = wwwOrigin;
export const dexHost = "dex.pud.dev";

export function httpUrl(value: unknown): URL | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value, dexOrigin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    // Relative vault paths are resolved against their source note separately.
    if (url.origin !== dexOrigin || /^\s*(?:https?:|\/\/)/i.test(value)) return url;
  } catch { /* Invalid link. */ }
}

// A fixed-length filename also works for IPv6, IDNs and long hostnames.
export function faviconId(host: string) {
  return createHash("sha256").update(host).digest("hex").slice(0, 24);
}

export function faviconUrl(href: unknown) {
  const url = href instanceof URL ? href : httpUrl(href);
  if (!url || !linkAttributes(url, dexOrigin).target) return;
  return `/favicons/${faviconId(url.hostname)}.png`;
}

export function outboundAttributes(href: unknown): Record<string, string> {
  const navigation = linkAttributes(href, dexOrigin);
  const icon = navigation.target && faviconUrl(href);
  return { ...navigation, ...(icon ? { style: `--site-icon: url(${icon})` } : {}) };
}
