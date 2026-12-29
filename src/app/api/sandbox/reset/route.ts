import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { resetSandboxDatabase } from "@/lib/data/repository";

const resetSchema = z.object({
  mode: z.enum(["synthetic_demo", "empty"]),
});

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const payload = resetSchema.parse(await request.json());
    await resetSandboxDatabase(session, payload.mode);
    return NextResponse.json({ reset: true, mode: payload.mode });
  });
}
