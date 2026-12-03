import { NextResponse } from "next/server";

/** Catch any /item URL and remove it from the index with HTTP 410 Gone. */
export function GET() {
  return new NextResponse("Gone", {
    status: 410,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export function HEAD() {
  return GET();
}
