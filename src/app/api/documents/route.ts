import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { getWorkspaceSnapshot, uploadDocumentRecord } from "@/lib/data/repository";
import { documentInputSchema } from "@/lib/validation/schemas";

export async function GET() {
  return withAuthenticatedSession(async (session) => {
    const snapshot = await getWorkspaceSnapshot(session);
    return NextResponse.json({ data: snapshot.documents });
  });
}

export async function POST(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawMeta = {
        title: String(formData.get("title") ?? ""),
        category: String(formData.get("category") ?? ""),
        entity_type: String(formData.get("entity_type") ?? ""),
        entity_id: String(formData.get("entity_id") ?? ""),
        access_level: String(formData.get("access_level") ?? "internal"),
        expiry_date: formData.get("expiry_date") ? String(formData.get("expiry_date")) : null,
        notes: formData.get("notes") ? String(formData.get("notes")) : null,
      };
      const parsed = documentInputSchema.parse(rawMeta);
      let buffer: Buffer;
      let fileName = "uploaded-evidence.pdf";
      let mimeType = "application/pdf";

      if (file instanceof File) {
        buffer = Buffer.from(await file.arrayBuffer());
        fileName = file.name || fileName;
        mimeType = file.type || mimeType;
      } else {
        buffer = Buffer.from(
          `AgriTrace Intelligence Document Metadata Record\nTitle: ${parsed.title}\nGenerated: ${new Date().toISOString()}\n`,
          "utf-8"
        );
        fileName = `${parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
        mimeType = "text/plain";
      }

      const created = await uploadDocumentRecord(session, parsed, {
        fileName,
        mimeType,
        buffer,
      });
      return NextResponse.json({ data: created }, { status: 201 });
    }

    const json = await request.json();
    const parsed = documentInputSchema.parse(json);
    const buffer = Buffer.from(
      `AgriTrace Intelligence Evidence Record\nTitle: ${parsed.title}\nCategory: ${parsed.category}\nCreated: ${new Date().toISOString()}\n`,
      "utf-8"
    );
    const created = await uploadDocumentRecord(session, parsed, {
      fileName: `${parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`,
      mimeType: "text/plain",
      buffer,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  });
}
