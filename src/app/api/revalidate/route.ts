import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { VALID_PORTFOLIO_CACHE_TAGS } from "@/lib/portfolioTypes";
import { createScopedSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

async function verifyAdminRequest(request: Request): Promise<NextResponse | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json(
      { error: "Authentication required to revalidate cache." },
      { status: 401 }
    );
  }

  const scoped = createScopedSupabaseClient(token);
  if (!scoped) {
    return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
  }

  const {
    data: { user },
    error: userError,
  } = await scoped.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  const { data: adminRow, error: adminError } = await scoped
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    return NextResponse.json(
      { error: "Admin permissions required to revalidate cache." },
      { status: 403 }
    );
  }

  return null;
}

export async function POST(request: Request) {
  const authError = await verifyAdminRequest(request);
  if (authError) return authError;

  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  const rawTags = Array.isArray(body?.tags) ? body.tags : [];

  const validTags = rawTags.filter(
    (tag): tag is string => typeof tag === "string" && VALID_PORTFOLIO_CACHE_TAGS.has(tag)
  );

  if (validTags.length === 0) {
    return NextResponse.json({ error: "No valid cache tags provided." }, { status: 400 });
  }

  for (const tag of validTags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({ revalidated: validTags });
}
