import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { createCropRecord, getWorkspaceSnapshot } from "@/lib/data/repository";
import { cropInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.crops });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = cropInputSchema.parse(await request.json());
    const created = await createCropRecord(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
