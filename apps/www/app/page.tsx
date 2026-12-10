import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/features/home/hero";
import { RoryLetter } from "@/features/home/rory-letter.tsx";
import { DesktopOnly } from "@/features/home/home-width";
import { MobileDesktopNote, MobileLearnMore, MobileMasthead } from "@/features/home/mobile-home";
import { QaBarSection } from "@/features/home/qa-bar/section";
import { SectionEntrances } from "@/features/home/section-entrances";
import { DexSection } from "@/features/puddex/dex-section";
import { SupporterSection } from "@/features/supporters/supporter-section";
import { WaitlistSection } from "@/features/waitlist/waitlist-section";

export default function HomePage() {
  return (
    <SectionEntrances>
      <DesktopOnly><SiteHeader /></DesktopOnly>
      <MobileMasthead />
      <main className="home-row gap-y-7 pb-7 sm:gap-y-10 sm:pb-10">
        <Hero />
        <MobileLearnMore />
        <div className="home-row">
          <RoryLetter />
          <DesktopOnly><WaitlistSection /></DesktopOnly>
        </div>
        <MobileDesktopNote />
        <DesktopOnly>
          <QaBarSection />
          <DexSection />
          <SupporterSection />
        </DesktopOnly>
      </main>
      <DesktopOnly><SiteFooter /></DesktopOnly>
    </SectionEntrances>
  );
}
