import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { GettingStarted } from "@/features/home/getting-started";
import { Hero } from "@/features/home/hero";
import { ProofComparison } from "@/features/home/proof-comparison";
import { QaBarSection } from "@/features/home/qa-bar/section";
import { DexSection } from "@/features/puddex/dex-section";
import { SupporterSection } from "@/features/supporters/supporter-section";
import { WaitlistSection } from "@/features/waitlist/waitlist-section";

export default function HomePage() {
  return (
    <div className="home-rails">
      <SiteHeader />
      <main className="home-row gap-y-7 pt-gutter pb-7 sm:gap-y-10 sm:pb-10">
        <Hero />
        <WaitlistSection />
        <ProofComparison />
        <GettingStarted />
        <QaBarSection />
        <DexSection />
        <SupporterSection />
      </main>
      <SiteFooter />
    </div>
  );
}
