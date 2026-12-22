import { Suspense } from "react";
import type { Metadata } from "next";
import { PROFILE } from "@/data/portfolio";
import { PortfolioProvider } from "@/context/PortfolioContext";
import { getCachedInitialPortfolio } from "@/lib/portfolioServer";
import { getSiteUrl } from "@/lib/siteUrl";
import { BusinessCardPageClient } from "@/components/BusinessCardPageClient";
import { BusinessCardJsonLd } from "@/components/PortfolioJsonLd";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Business Card",
  description: `Digital business card for ${PROFILE.name}. View contact details, QR code, and portfolio links.`,
  alternates: {
    canonical: `${siteUrl}/business-card`,
  },
  openGraph: {
    title: `${PROFILE.name} — Digital Business Card`,
    description: `Connect with ${PROFILE.name} via interactive digital business card.`,
    url: `${siteUrl}/business-card`,
    type: "profile",
  },
};

async function BusinessCardDataShell() {
  const initialData = await getCachedInitialPortfolio();
  return (
    <>
      <BusinessCardJsonLd data={initialData.state} />
      <PortfolioProvider initialData={initialData}>
        <BusinessCardPageClient />
      </PortfolioProvider>
    </>
  );
}

function BusinessCardFallback() {
  return (
    <main className="min-h-screen w-full bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[460px] aspect-[1.62/1] rounded-[1.75rem] bg-neutral-900/90 border border-white/10 animate-pulse" />
    </main>
  );
}

export default function BusinessCardPage() {
  return (
    <Suspense fallback={<BusinessCardFallback />}>
      <BusinessCardDataShell />
    </Suspense>
  );
}
