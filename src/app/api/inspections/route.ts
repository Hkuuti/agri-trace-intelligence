import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createInspection, getWorkspaceSnapshot } from "@/lib/data/repository";
import { inspectionInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.inspections });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = inspectionInputSchema.parse(await request.json());
    const created = await createInspection(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
