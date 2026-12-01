import { NextResponse } from "next/server";
import { prisma, withDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Missing file." }, { status: 404 });

  try {
    const asset = await withDb(() =>
      prisma.mediaAsset.findUnique({
        where: { id },
        select: { bytes: true, mimeType: true, filename: true },
      }),
    );
    if (!asset) return NextResponse.json({ error: "File not found." }, { status: 404 });

    return new NextResponse(new Uint8Array(asset.bytes), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(asset.bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Disposition": `inline; filename="${asset.filename.replace(/"/g, "")}"`,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load that file." }, { status: 500 });
  }
}
