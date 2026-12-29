import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createFarm, getWorkspaceSnapshot } from "@/lib/data/repository";
import { farmInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.farms });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = farmInputSchema.parse(await request.json());
    const created = await createFarm(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
