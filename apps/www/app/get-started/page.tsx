import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { GettingStarted } from "@/features/home/getting-started";

export const metadata: Metadata = {
  title: "Your first proof · Pud.dev",
  description: "Install Pud, write a TypeScript property, and check it with Lean. Follow the terminal walkthrough or copy the instructions for your coding agent.",
};

export default function GetStartedPage() {
  return (
    <div className="home-rails">
      <SiteHeader onHome={false} />
      <main className="home-row py-7 sm:py-10">
        <GettingStarted />
      </main>
      <SiteFooter currentPath="/get-started" />
    </div>
  );
}
