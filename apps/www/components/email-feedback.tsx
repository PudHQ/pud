"use client";

import { useEffect } from "react";
import { installEmailCopy } from "@pud/navigation/email";

export function EmailFeedback() {
  useEffect(() => installEmailCopy(document), []);
  return null;
}
