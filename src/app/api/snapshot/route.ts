import fs from "node:fs";
import { NextResponse } from "next/server";
import { createScopedSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter((candidate): candidate is string => Boolean(candidate));

function findLocalBrowserExecutable(): string | null {
  for (const candidate of BROWSER_CANDIDATES) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Skip inaccessible paths
    }
  }
  return null;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "::1" ||
    lower === "[::1]" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower === "metadata.google.internal"
  ) {
    return true;
  }

  // Block private / loopback / link-local IPv4 ranges
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  if (lower.startsWith("[fc") || lower.startsWith("[fd") || lower.startsWith("[fe80:")) {
    return true;
  }

  return false;
}

function normalizeTargetUrl(rawUrl: string): URL | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname.includes(".")) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function captureWithLocalBrowser(targetUrl: string, executablePath: string) {
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      ignoreHTTPSErrors: true,
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    });

    const page = await context.newPage();
    await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });

    // Brief settle for web fonts and hero assets
    await page.waitForLoadState("networkidle", { timeout: 3500 }).catch(() => {});
    await page.waitForTimeout(500);

    const title = await page.title().catch(() => "");
    const buffer = await page.screenshot({
      type: "jpeg",
      quality: 80,
      fullPage: false,
    });

    return {
      image: `data:image/jpeg;base64,${buffer.toString("base64")}`,
      title,
      url: targetUrl,
    };
  } finally {
    await browser.close();
  }
}

async function captureWithMicrolinkFallback(targetUrl: string) {
  const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&screenshot=true&meta=true`;
  const response = await fetch(apiUrl, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Screenshot service returned HTTP ${response.status}`);
  }
  const json = (await response.json()) as {
    status?: string;
    data?: { title?: string; screenshot?: { url?: string } };
  };
  const screenshotUrl = json?.data?.screenshot?.url;
  if (!screenshotUrl) {
    throw new Error("No screenshot URL returned by fallback service.");
  }

  const imgRes = await fetch(screenshotUrl, { signal: AbortSignal.timeout(12000) });
  if (!imgRes.ok) {
    throw new Error("Failed to download fallback screenshot image.");
  }
  const contentType = imgRes.headers.get("content-type") || "image/png";
  const arrayBuffer = await imgRes.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");

  return {
    image: `data:${contentType};base64,${base64}`,
    title: json?.data?.title ?? "",
    url: targetUrl,
  };
}

export async function POST(request: Request) {
  try {
    // Enforce Supabase admin RBAC when Supabase is configured
    if (isSupabaseConfigured) {
      const authHeader = request.headers.get("authorization") ?? "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      if (!token) {
        return NextResponse.json(
          { error: "Authentication required to capture snapshots." },
          { status: 401 }
        );
      }

      const scopedClient = createScopedSupabaseClient(token);
      if (!scopedClient) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }

      const { data: userData, error: userError } = await scopedClient.auth.getUser(token);
      if (userError || !userData?.user) {
        return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
      }

      const { data: adminRow } = await scopedClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (!adminRow?.user_id) {
        return NextResponse.json({ error: "Admin privileges required." }, { status: 403 });
      }
    }

    const body = (await request.json().catch(() => null)) as { url?: string } | null;
    if (!body?.url || typeof body.url !== "string") {
      return NextResponse.json({ error: "Please provide a valid URL." }, { status: 400 });
    }

    const parsed = normalizeTargetUrl(body.url);
    if (!parsed) {
      return NextResponse.json(
        { error: "Enter a valid public website URL (e.g. https://example.com)." },
        { status: 400 }
      );
    }

    if (isBlockedHostname(parsed.hostname)) {
      return NextResponse.json(
        { error: "Local and private network URLs cannot be crawled." },
        { status: 400 }
      );
    }

    const targetUrl = parsed.toString();
    const executablePath = findLocalBrowserExecutable();

    if (executablePath) {
      try {
        const result = await captureWithLocalBrowser(targetUrl, executablePath);
        return NextResponse.json(result);
      } catch (localErr) {
        // Attempt fallback before failing
        try {
          const fallback = await captureWithMicrolinkFallback(targetUrl);
          return NextResponse.json(fallback);
        } catch {
          const message =
            localErr instanceof Error ? localErr.message : "Unable to capture website snapshot.";
          return NextResponse.json(
            { error: `Could not crawl page: ${message}` },
            { status: 502 }
          );
        }
      }
    }

    const fallbackResult = await captureWithMicrolinkFallback(targetUrl);
    return NextResponse.json(fallbackResult);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error capturing website snapshot.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
