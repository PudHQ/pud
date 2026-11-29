"use client";

import type { MouseEvent } from "react";
import { KeycapLink } from "@/components/keycap";
import { analytics } from "@/lib/analytics";

function focusSignup(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  analytics?.capture("alpha_signup_cta_clicked");
  // Allow native fragment navigation to scroll before focusing the field.
  requestAnimationFrame(() => document.getElementById("alpha-entry")?.focus({ preventScroll: true }));
}

export function JoinWaitlistLink() {
  return (
    <KeycapLink href="/#waitlist" variant="beige-pink" onClick={focusSignup}
      face={{ className: "px-2.5 sm:px-3.5 phone:px-1 compact-nav:px-0.5" }}
      className="shrink-0 whitespace-nowrap phone:text-xs">
      Join waitlist
    </KeycapLink>
  );
}
