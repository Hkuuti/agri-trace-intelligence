import { NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { getWorkspaceSnapshot } from "@/lib/data/repository";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ session, snapshot });
  });
}
