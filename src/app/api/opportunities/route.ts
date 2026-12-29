import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createOpportunity, getWorkspaceSnapshot } from "@/lib/data/repository";
import { opportunityInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.opportunities });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = opportunityInputSchema.parse(await request.json());
    const created = await createOpportunity(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
