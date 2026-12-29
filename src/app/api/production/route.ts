import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createProductionRecord, getWorkspaceSnapshot } from "@/lib/data/repository";
import { productionInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.production });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = productionInputSchema.parse(await request.json());
    const created = await createProductionRecord(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
