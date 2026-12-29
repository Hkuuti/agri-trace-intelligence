import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { getWorkspaceSnapshot, upsertFarmBoundary } from "@/lib/data/repository";
import { farmBoundaryInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.boundaries });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = farmBoundaryInputSchema.parse(await request.json());
    const saved = await upsertFarmBoundary(session, payload);
    return NextResponse.json({ data: saved }, { status: 201 });
  });
}
