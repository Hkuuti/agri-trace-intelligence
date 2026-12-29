import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createCooperative, getWorkspaceSnapshot } from "@/lib/data/repository";
import { cooperativeInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.cooperatives });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = cooperativeInputSchema.parse(await request.json());
    const created = await createCooperative(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
