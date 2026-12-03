import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { PortfolioProvider } from "@/context/PortfolioContext";
import { getCachedInitialPortfolio } from "@/lib/portfolioServer";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ExperienceSection } from "@/components/ExperienceSection";
import { CertificationsSection } from "@/components/CertificationsSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { ContactSection } from "@/components/ContactSection";
import { PortfolioJsonLd } from "@/components/PortfolioJsonLd";
import { PortfolioPageSkeleton } from "@/components/Skeletons";

async function PortfolioDataShell() {
  "use cache";
  cacheLife("hours");
  const initialData = await getCachedInitialPortfolio();

  return (
    <>
      <PortfolioJsonLd data={initialData.state} />
      <PortfolioProvider initialData={initialData}>
        <div className="flex flex-col w-full">
          <HeroSection />
          <ExperienceSection />
          <CertificationsSection />
          <ProjectsSection />
          <ContactSection />
        </div>
      </PortfolioProvider>
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="w-full pt-20 pb-24 md:pb-0 bg-background">
        <Suspense fallback={<PortfolioPageSkeleton />}>
          <PortfolioDataShell />
        </Suspense>
      </main>
    </>
  );
}
