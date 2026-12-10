"use client";

import type { MouseEvent } from "react";
import { KeycapLink } from "@/components/keycap";
import { analytics } from "@/lib/analytics";
import { alphaEntryPath } from "@/lib/links";

function focusSignup(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  analytics?.capture("alpha_signup_cta_clicked");
  const target = document.getElementById("alpha-entry");
  target?.focus({ preventScroll: true });
}

export function JoinWaitlistLink() {
  return (
    <KeycapLink href={alphaEntryPath} variant="beige-pink" onClick={focusSignup} aria-label="Join waitlist"
      face={{ className: "px-1 compact-nav:px-0.5 sm:px-3.5" }}
      className="shrink-0 whitespace-nowrap max-sm:text-xs">
      <span><span className="small-phone:sr-only">Join </span><span className="small-phone:capitalize">waitlist</span></span>
    </KeycapLink>
  );
}
