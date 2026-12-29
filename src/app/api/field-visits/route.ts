import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createFieldVisit, getWorkspaceSnapshot } from "@/lib/data/repository";
import { fieldVisitInputSchema } from "@/lib/validation/schemas";
import { assertPermission } from "@/lib/auth/rbac";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    assertPermission(session.role, "view_field_ops");
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.fieldVisits });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = fieldVisitInputSchema.parse(await request.json());
    const created = await createFieldVisit(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
