import { PROFILE } from "@/data/portfolio";
import type { PortfolioState } from "@/lib/portfolioTypes";
import { getSiteUrl } from "@/lib/siteUrl";

interface PortfolioJsonLdProps {
  data: PortfolioState;
}

function isRealProfileUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    // Skip bare root placeholder URLs like "https://github.com" or "https://linkedin.com"
    const path = parsed.pathname.replace(/\/+$/, "");
    return path.length > 0;
  } catch {
    return false;
  }
}

function isRealProjectUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.endsWith("example.com")) return false;
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function PortfolioJsonLd({ data }: PortfolioJsonLdProps) {
  const siteUrl = getSiteUrl();
  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;
  const profilePageId = `${siteUrl}/#profilepage`;

  const currentRole =
    data.experiences.find((exp) => exp.current) ?? data.experiences[0] ?? null;

  const sameAs = [
    data.contact.socials.linkedin,
    data.contact.socials.github,
    data.contact.socials.facebook,
  ].filter(isRealProfileUrl);

  const credentials = data.certifications.slice(0, 20).map((cert) => ({
    "@type": "EducationalOccupationalCredential",
    name: cert.title,
    description: cert.details,
    credentialCategory: "certificate",
    recognizedBy: {
      "@type": "Organization",
      name: cert.issuer,
    },
  }));

  const projectItems = data.projects.slice(0, 16).map((proj, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "SoftwareApplication",
      name: proj.title,
      description: proj.details,
      applicationCategory: "WebApplication",
      ...(isRealProjectUrl(proj.liveUrl) ? { url: proj.liveUrl } : {}),
      ...(isRealProjectUrl(proj.githubUrl) ? { codeRepository: proj.githubUrl } : {}),
      ...(proj.techStack.length > 0 ? { keywords: proj.techStack.join(", ") } : {}),
      author: { "@id": personId },
    },
  }));

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: `${PROFILE.name} — Portfolio`,
        description: `${PROFILE.name} — ${PROFILE.bio}`,
        publisher: { "@id": personId },
        inLanguage: "en-US",
      },
      {
        "@type": "ProfilePage",
        "@id": profilePageId,
        url: siteUrl,
        name: `${PROFILE.name} — Full-Stack Software Engineer & Portfolio`,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
        inLanguage: "en-US",
      },
      {
        "@type": "Person",
        "@id": personId,
        name: PROFILE.name,
        url: siteUrl,
        image: `${siteUrl}${PROFILE.portraitSrc}`,
        jobTitle: currentRole?.role || "Full-Stack Software Engineer",
        ...(currentRole?.company
          ? {
              worksFor: {
                "@type": "Organization",
                name: currentRole.company,
              },
            }
          : {}),
        description: PROFILE.bio,
        ...(data.contact.email ? { email: `mailto:${data.contact.email}` } : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
        ...(data.coreStack.length > 0 ? { knowsAbout: data.coreStack } : {}),
        ...(credentials.length > 0 ? { hasCredential: credentials } : {}),
        mainEntityOfPage: { "@id": profilePageId },
      },
      ...(projectItems.length > 0
        ? [
            {
              "@type": "ItemList",
              "@id": `${siteUrl}/#projects`,
              name: `${PROFILE.name} — Featured Projects`,
              itemListElement: projectItems,
            },
          ]
        : []),
    ],
  };

  // Escape "<" so embedded user text can never terminate the <script> tag
  const serialized = JSON.stringify(graph).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}
