import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { deleteFarmer, updateFarmer } from "@/lib/data/repository";
import { farmerInputSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return withAuthenticatedSession(async (session) => {
    const partialSchema = farmerInputSchema.partial();
    const patch = partialSchema.parse(await request.json());
    const updated = await updateFarmer(session, id, patch);
    return NextResponse.json({ data: updated });
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return withAuthenticatedSession(async (session) => {
    await deleteFarmer(session, id);
    return NextResponse.json({ deleted: true });
  });
}
