import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDb } from "@/lib/data/local-store";
import {
  createLocalSessionToken,
  LOCAL_DEMO_PERSONAS,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/route-helpers";

const loginSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().optional(),
  personaUserId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = loginSchema.parse(await request.json());

    if (isSupabaseConfigured()) {
      if (!body.email || !body.password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: body.email,
        password: body.password,
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message ?? "Invalid credentials." },
          { status: 401 }
        );
      }
      return NextResponse.json({ authenticated: true, mode: "supabase" });
    }

    const db = readLocalDb();
    let profile = body.personaUserId
      ? db.profiles.find((p) => p.id === body.personaUserId)
      : undefined;

    if (!profile && body.email) {
      profile = db.profiles.find(
        (p) => p.email.toLowerCase() === body.email?.toLowerCase()
      );
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Account not found in local sandbox directory." },
        { status: 401 }
      );
    }

    const membership = db.organization_members.find(
      (m) => m.profile_id === profile.id && m.status === "active"
    );
    if (!membership) {
      return NextResponse.json(
        { error: "No active organization membership found for this user." },
        { status: 403 }
      );
    }

    const token = createLocalSessionToken(profile.id, membership.organization_id);
    const response = NextResponse.json({
      authenticated: true,
      mode: "local_sandbox",
      user: {
        userId: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: membership.role,
        organizationId: membership.organization_id,
      },
    });

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  return NextResponse.json({
    mode: isSupabaseConfigured() ? "supabase" : "local_sandbox",
    personas: isSupabaseConfigured() ? [] : LOCAL_DEMO_PERSONAS,
  });
}
