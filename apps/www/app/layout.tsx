import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EmailFeedback } from "@/components/email-feedback";
import "@pud/navigation/email.css";
import "./styles.css";

export const metadata: Metadata = {
  title: "Pud.dev by Rory McMeekin",
  description: "Prove your TypeScript. State a property in TypeScript and check it with Pud and Lean.",
  icons: { icon: "/pud.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="scroll-pt-nav-height bg-white font-sans leading-normal text-ink">
      <body>{children}<EmailFeedback /></body>
    </html>
  );
}
