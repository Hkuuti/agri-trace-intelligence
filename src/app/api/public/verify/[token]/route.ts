import { NextRequest, NextResponse } from "next/server";
import { getPublicBatchByToken } from "@/lib/data/repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const batch = await getPublicBatchByToken(token);
  if (!batch) {
    return NextResponse.json({ error: "Verification token not found." }, { status: 404 });
  }
  return NextResponse.json({ data: batch });
}
