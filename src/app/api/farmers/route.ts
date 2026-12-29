import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createFarmer, getWorkspaceSnapshot } from "@/lib/data/repository";
import { farmerInputSchema } from "@/lib/validation/schemas";
import { assertPermission } from "@/lib/auth/rbac";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    assertPermission(session.role, "view_farmers");
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.farmers });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = farmerInputSchema.parse(await request.json());
    const created = await createFarmer(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
