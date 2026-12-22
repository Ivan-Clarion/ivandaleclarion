import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/siteUrl";

const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Applebot",
  "Applebot-Extended",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/business-card", "/llms.txt"],
        disallow: ["/api/"],
      },
      {
        userAgent: AI_AND_SEARCH_BOTS,
        allow: ["/", "/business-card", "/llms.txt"],
        disallow: ["/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
