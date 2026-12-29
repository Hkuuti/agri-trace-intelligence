import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { addTraceabilityEvent, getWorkspaceSnapshot } from "@/lib/data/repository";
import { traceabilityEventInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.events });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = traceabilityEventInputSchema.parse(await request.json());
    const created = await addTraceabilityEvent(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
