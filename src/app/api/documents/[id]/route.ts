import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { reviewDocumentRecord } from "@/lib/data/repository";
import { documentReviewSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return withAuthenticatedSession(async (session) => {
    const payload = documentReviewSchema.parse(await request.json());
    const updated = await reviewDocumentRecord(session, id, payload);
    return NextResponse.json({ data: updated });
  });
}
