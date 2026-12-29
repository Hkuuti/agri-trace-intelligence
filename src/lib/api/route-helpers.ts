import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireSession } from "@/lib/auth/session";
import type { AuthSession } from "@/types/domain";

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      { status: 400 }
    );
  }

  const message = error instanceof Error ? error.message : "Unexpected server error.";
  if (message.startsWith("Unauthorized")) {
    return NextResponse.json({ error: message }, { status: 401 });
  }
  if (message.startsWith("Forbidden")) {
    return NextResponse.json({ error: message }, { status: 403 });
  }
  if (message.includes("not found")) {
    return NextResponse.json({ error: message }, { status: 404 });
  }
  if (message.includes("already exists") || message.includes("Invalid")) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function withAuthenticatedSession(
  handler: (session: AuthSession) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const session = await requireSession();
    return await handler(session);
  } catch (error) {
    return handleApiError(error);
  }
}
