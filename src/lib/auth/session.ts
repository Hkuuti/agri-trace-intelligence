import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDb } from "@/lib/data/local-store";
import { DEMO_ORG_ID, DEMO_USERS } from "@/lib/data/synthetic-seed";
import type { AuthSession, UserRole } from "@/types/domain";

export const SESSION_COOKIE_NAME = "agritrace_session";

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string {
  return process.env.AGRITRACE_SESSION_SECRET || EPHEMERAL_DEV_SECRET;
}

interface TokenPayload {
  userId: string;
  organizationId: string;
  exp: number;
}

export function createLocalSessionToken(userId: string, organizationId: string): string {
  const payload: TokenPayload = {
    userId,
    organizationId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyLocalSessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as TokenPayload;
    if (!parsed.userId || !parsed.organizationId || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, full_name, email, default_organization_id")
        .eq("id", user.id)
        .single();

      const { data: memberships } = await supabase
        .from("organization_members")
        .select("organization_id, role, status, organizations(name)")
        .eq("profile_id", user.id)
        .eq("status", "active");

      const activeMember =
        memberships?.find((m) => m.organization_id === profile?.default_organization_id) ??
        memberships?.[0];

      if (!activeMember) {
        return null;
      }

      const orgData = activeMember.organizations as unknown as { name?: string } | null;
      return {
        userId: user.id,
        email: profile?.email ?? user.email ?? "",
        fullName: profile?.full_name ?? user.email ?? "AgriTrace User",
        organizationId: activeMember.organization_id,
        organizationName: orgData?.name ?? "Organization",
        role: activeMember.role as UserRole,
        mode: "supabase",
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  const payload = verifyLocalSessionToken(rawToken);
  if (!payload) {
    return null;
  }

  const db = readLocalDb();
  const profile = db.profiles.find((p) => p.id === payload.userId);
  const member = db.organization_members.find(
    (m) =>
      m.profile_id === payload.userId &&
      m.organization_id === payload.organizationId &&
      m.status === "active"
  );
  const org = db.organizations.find((o) => o.id === payload.organizationId);

  if (!profile || !member || !org) {
    return null;
  }

  return {
    userId: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    organizationId: org.id,
    organizationName: org.name,
    role: member.role,
    mode: "local_sandbox",
  };
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    throw new Error("Unauthorized: authentication required.");
  }
  return session;
}

export const LOCAL_DEMO_PERSONAS: Array<{
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId: string;
  description: string;
}> = [
  {
    userId: DEMO_USERS.superAdmin,
    email: "admin@agritrace-demo.org",
    fullName: "Amara Ochieng",
    role: "super_admin",
    organizationId: DEMO_ORG_ID,
    description: "Full platform governance, tenant administration, and audit access.",
  },
  {
    userId: DEMO_USERS.opsManager,
    email: "operations@agritrace-demo.org",
    fullName: "Grace Wanjiku",
    role: "operations_manager",
    organizationId: DEMO_ORG_ID,
    description: "Supply chain, verification, due diligence, and cooperative operations.",
  },
  {
    userId: DEMO_USERS.fieldOfficer,
    email: "field@agritrace-demo.org",
    fullName: "Eric Nshimiyimana",
    role: "field_officer",
    organizationId: DEMO_ORG_ID,
    description: "Farmer onboarding, GPS boundary capture, inspections, and field visits.",
  },
  {
    userId: DEMO_USERS.coopManager,
    email: "coop@agritrace-demo.org",
    fullName: "Samuel Kiprop",
    role: "cooperative_manager",
    organizationId: DEMO_ORG_ID,
    description: "Cooperative registry, production records, and batch aggregation.",
  },
  {
    userId: DEMO_USERS.investor,
    email: "investor@agritrace-demo.org",
    fullName: "Claire Moreau",
    role: "investor",
    organizationId: DEMO_ORG_ID,
    description: "Institutional analytics, authorized documents, and due diligence (PII masked).",
  },
  {
    userId: DEMO_USERS.analyst,
    email: "analyst@agritrace-demo.org",
    fullName: "David Kamau",
    role: "read_only_analyst",
    organizationId: DEMO_ORG_ID,
    description: "Read-only reporting, spatial analytics, and audit review.",
  },
];
