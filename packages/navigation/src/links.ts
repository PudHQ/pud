export const wwwOrigin = "https://pud.dev";
export const dexOrigin = "https://dex.pud.dev";

type Navigation = { target?: "_blank"; rel?: "noopener noreferrer"; href?: string };

/** Classify against the app's public origin at render time. A fully-qualified
 * self-link follows the current deployment, including its preview or local port. */
export function linkAttributes(href: unknown, origin: string): Navigation {
  if (typeof href !== "string" && !(href instanceof URL)) return {};
  try {
    const url = new URL(href, origin);
    if (url.protocol !== "https:" && url.protocol !== "http:") return {};
    if (url.origin !== new URL(origin).origin) return { target: "_blank", rel: "noopener noreferrer" };
    if (href instanceof URL || /^\s*(?:https?:|\/\/)/i.test(href)) {
      // Never reinterpret a leading double slash in the path as another host.
      return { href: url.pathname.startsWith("//") ? `/.${url.pathname}${url.search}${url.hash}` : url.pathname + url.search + url.hash };
    }
  } catch { /* An empty or malformed destination has no outbound behavior. */ }
  return {};
}

function validMailbox(address: string) {
  const at = address.lastIndexOf("@");
  if (at < 1 || at > 64 || address.length > 254) return false;
  const local = address.slice(0, at), domain = address.slice(at + 1);
  const atom = /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+$/u;
  const name = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{N}])?$/u;
  return local.split(".").every(piece => atom.test(piece)) && domain.split(".").every(piece => name.test(piece));
}

/** Keep the recipient and its case. A subject or body is never clipboard text. */
export function addressFromMailto(href: unknown) {
  if (typeof href !== "string" || !/^\s*mailto:/i.test(href)) return;
  try {
    const url = new URL(href);
    const recipients = (decodeURIComponent(url.pathname) || url.searchParams.get("to") || "").split(",").map(address => address.trim());
    if (recipients.every(validMailbox)) return recipients.join(", ");
  } catch { /* Malformed percent encodings cannot be an actionable address. */ }
}

export function copyAddressAttributes(address: string, label?: string) {
  const name = label && label !== address ? `${label} (copy email address ${address})` : `Copy email address ${address}`;
  return { type: "button", "data-copy-email": address, "aria-label": name } as const;
}

/** Distinguish an invalid email action (render plain text) from an ordinary
 * link. WHATWG URL also recognizes whitespace the browser strips in a scheme. */
export function emailDestination(href: unknown): { address?: string } | undefined {
  if (typeof href !== "string" && !(href instanceof URL)) return;
  try {
    const url = new URL(href, wwwOrigin);
    if (url.protocol === "mailto:") return { address: addressFromMailto(url.href) };
  } catch { /* Not an email action. */ }
}

/** A contact retains its artwork, theme and accessible description. Never
 * forward anchor-only refs, navigation listeners or href onto a native button. */
export function contactAppearance(attributes: object) {
  return Object.fromEntries(Object.entries(attributes).filter(([key]) =>
    /^(?:data-|aria-)/.test(key) || ["class", "className", "dir", "id", "lang", "style", "title"].includes(key)));
}
