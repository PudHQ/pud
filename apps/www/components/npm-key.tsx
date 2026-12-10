import { npmPackage } from "@/lib/links";
import { KeycapLink } from "./keycap";

export function NpmKey({ className = "" }: { className?: string }) {
  return <KeycapLink href={npmPackage} variant="npm" aria-label="pud.dev on npm"
    className={className} face={{ className: "p-0", contentClassName: "absolute inset-0" }}>
    {/* Classic lettering from npm/logos. The cap follows its original silhouette. */}
    <svg aria-hidden="true" focusable="false" viewBox="0 0 18 7" preserveAspectRatio="none" className="size-full fill-current">
      <path d="M1 1v4h2V2h1v3h1V1h1v5h2V2h1v2H8v1h2V1h1v4h2V2h1v3h1V2h1v3h1V1z" />
    </svg>
  </KeycapLink>;
}
