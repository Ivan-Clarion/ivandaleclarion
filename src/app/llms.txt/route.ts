import { NextResponse } from "next/server";
import { PROFILE } from "@/data/portfolio";
import { formatSchoolYearRange, sortEducationHistory } from "@/lib/educationUtils";
import { formatExperiencePeriod } from "@/lib/experienceUtils";
import { getCachedInitialPortfolio } from "@/lib/portfolioServer";
import { getSiteUrl } from "@/lib/siteUrl";

function isMeaningfulUrl(url?: string | null, requirePath = false): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.endsWith("example.com")) return false;
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (requirePath) {
      return parsed.pathname.replace(/\/+$/, "").length > 0;
    }
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const { state } = await getCachedInitialPortfolio();
  const personName = state.profileName || PROFILE.name;
  const sortedEducation = sortEducationHistory(state.education);
  const lines: string[] = [];

  lines.push(`# ${personName}`);
  lines.push("");
  lines.push(`> ${PROFILE.headline}`);
  lines.push("");
  lines.push(PROFILE.bio);
  lines.push("");
  if (state.businessCard.jobTitle) {
    const roleLine = state.businessCard.companyName
      ? `${state.businessCard.jobTitle} at ${state.businessCard.companyName}`
      : state.businessCard.jobTitle;
    lines.push(`- Role: ${roleLine}`);
  }
  lines.push(`- Portfolio: ${siteUrl}`);
  lines.push(`- Digital Business Card: ${siteUrl}/business-card`);
  if (isMeaningfulUrl(state.businessCard.qrUrl)) {
    lines.push(`- Business Card QR Link: ${state.businessCard.qrUrl}`);
  }
  if (isMeaningfulUrl(state.cvFile.url)) {
    lines.push(`- Resume / CV (${state.cvFile.name}): ${state.cvFile.url}`);
  }
  lines.push(`- Email: ${state.contact.email}`);
  if (state.contact.phone) {
    lines.push(`- Phone: ${state.contact.phone}`);
  }

  const socialEntries: Array<[string, string | undefined]> = [
    ["LinkedIn", state.contact.socials.linkedin],
    ["GitHub", state.contact.socials.github],
    ["Facebook", state.contact.socials.facebook],
  ];
  for (const [label, url] of socialEntries) {
    if (isMeaningfulUrl(url, true)) {
      lines.push(`- ${label}: ${url}`);
    }
  }

  if (state.coreStack.length > 0) {
    lines.push("");
    lines.push("## Core Technologies & Stack");
    lines.push("");
    lines.push(state.coreStack.join(", "));
  }

  if (sortedEducation.length > 0) {
    lines.push("");
    lines.push("## Educational Background");
    lines.push("");
    for (const edu of sortedEducation) {
      const years = formatSchoolYearRange(edu.startYear, edu.endYear, edu.status);
      lines.push(`- **${edu.schoolName}** — ${edu.strandCourse} (${years}, ${edu.status})`);
    }
  }

  if (state.experiences.length > 0) {
    lines.push("");
    lines.push("## Work Experience");
    lines.push("");
    for (const exp of state.experiences) {
      const period = formatExperiencePeriod(exp.startDate, exp.endDate, exp.current);
      lines.push(`### ${exp.role} — ${exp.company} (${period})`);
      lines.push(exp.description);
      lines.push("");
    }
  }

  if (state.certifications.length > 0) {
    lines.push("## Professional Certifications");
    lines.push("");
    for (const cert of state.certifications) {
      const verifiedSuffix = cert.verified ? " [Verified]" : "";
      lines.push(`- **${cert.title}** — ${cert.issuer} (${cert.date})${verifiedSuffix}: ${cert.details}`);
    }
    lines.push("");
  }

  if (state.projects.length > 0) {
    lines.push("## Featured Projects");
    lines.push("");
    for (const proj of state.projects) {
      lines.push(`### ${proj.title} (${proj.date})`);
      lines.push(proj.details);
      if (proj.techStack.length > 0) {
        lines.push(`- Tech Stack: ${proj.techStack.join(", ")}`);
      }
      if (isMeaningfulUrl(proj.liveUrl)) {
        lines.push(`- Live URL: ${proj.liveUrl}`);
      }
      if (isMeaningfulUrl(proj.githubUrl)) {
        lines.push(`- Repository: ${proj.githubUrl}`);
      }
      lines.push("");
    }
  }

  return new NextResponse(lines.join("\n").trimEnd() + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
