import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mutateLocalDb } from "@/lib/data/local-store";
import { DEMO_ORG_ID } from "@/lib/data/synthetic-seed";
import { createLocalSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/route-helpers";

const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).optional(),
  organization_name: z.string().trim().min(2).max(140).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = registerSchema.parse(await request.json());

    if (isSupabaseConfigured()) {
      if (!body.password) {
        return NextResponse.json(
          { error: "Password of at least 8 characters is required." },
          { status: 400 }
        );
      }
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signUp({
        email: body.email,
        password: body.password,
        options: {
          data: { full_name: body.full_name },
        },
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message ?? "Registration failed." },
          { status: 400 }
        );
      }
      return NextResponse.json({ registered: true, mode: "supabase", userId: data.user.id }, { status: 201 });
    }

    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    const orgId = body.organization_name ? crypto.randomUUID() : DEMO_ORG_ID;

    mutateLocalDb((db) => {
      const exists = db.profiles.some(
        (p) => p.email.toLowerCase() === body.email.toLowerCase()
      );
      if (exists) {
        throw new Error("An account with this email already exists.");
      }

      if (body.organization_name) {
        db.organizations.push({
          id: orgId,
          name: body.organization_name,
          slug: `${body.organization_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${userId.slice(0, 6)}`,
          org_type: "agribusiness",
          country_code: "KE",
          description: "Registered organization workspace.",
          is_synthetic: false,
          created_at: now,
          updated_at: now,
        });
      }

      db.profiles.push({
        id: userId,
        full_name: body.full_name,
        email: body.email,
        phone: null,
        job_title: body.organization_name ? "Organization Administrator" : "Operations Analyst",
        default_organization_id: orgId,
        created_at: now,
        updated_at: now,
      });

      db.organization_members.push({
        id: crypto.randomUUID(),
        organization_id: orgId,
        profile_id: userId,
        role: body.organization_name ? "org_admin" : "read_only_analyst",
        status: "active",
        created_at: now,
        updated_at: now,
      });
    });

    const token = createLocalSessionToken(userId, orgId);
    const response = NextResponse.json(
      { registered: true, mode: "local_sandbox", userId, organizationId: orgId },
      { status: 201 }
    );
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
