import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createHarvestBatch, getWorkspaceSnapshot } from "@/lib/data/repository";
import { harvestBatchInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.batches });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = harvestBatchInputSchema.parse(await request.json());
    const created = await createHarvestBatch(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
