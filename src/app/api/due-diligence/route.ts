import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { getWorkspaceSnapshot, runDueDiligenceAssessment } from "@/lib/data/repository";
import { diligenceRunSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.assessments });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = diligenceRunSchema.parse(await request.json());
    const created = await runDueDiligenceAssessment(session, payload);
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
