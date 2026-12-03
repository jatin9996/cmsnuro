import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/lib/session";

/** Tracking params that may appear on the homepage without being treated as spam. */
const ALLOWED_HOME_QUERY = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "gclid",
  "fbclid",
  "msclkid",
  "gbraid",
  "wbraid",
  "ref",
]);

function gone() {
  return new NextResponse("Gone", {
    status: 410,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

function isLegacyCmsPath(pathname: string) {
  const path = pathname.toLowerCase();
  return (
    path === "/item" ||
    path.startsWith("/item/") ||
    path === "/wp-login.php" ||
    path === "/xmlrpc.php" ||
    path === "/feed" ||
    path.startsWith("/feed/") ||
    path.startsWith("/wp-admin") ||
    path.startsWith("/wp-content") ||
    path.startsWith("/wp-includes") ||
    path.startsWith("/category/") ||
    path.startsWith("/tag/") ||
    path.startsWith("/author/") ||
    path.startsWith("/comments/")
  );
}

/** Spam / Soft-404 crawl traps like /?item/h268674701 serving the homepage. */
function isJunkHomeQuery(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  if (pathname !== "/") return false;
  if (!search || search === "?") return false;

  const raw = search.toLowerCase();
  if (raw.includes("item/") || /[?&]item(=|&|$)/.test(raw)) return true;

  for (const key of searchParams.keys()) {
    const k = key.toLowerCase();
    if (k.includes("/") || k.startsWith("item")) return true;
    if (["p", "page_id", "attachment_id", "cat", "tag", "author", "s"].includes(k)) return true;
    if (!ALLOWED_HOME_QUERY.has(k)) return true;
  }

  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isLegacyCmsPath(pathname) || isJunkHomeQuery(request)) {
    return gone();
  }

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await readSession(token) : null;
  const isLogin = pathname === "/admin/login";

  if (isLogin) {
    if (session) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/item",
    "/item/:path*",
    "/admin/:path*",
    "/wp-admin",
    "/wp-admin/:path*",
    "/wp-login.php",
    "/wp-content/:path*",
    "/wp-includes/:path*",
    "/xmlrpc.php",
    "/feed",
    "/feed/:path*",
    "/category/:path*",
    "/tag/:path*",
    "/author/:path*",
    "/comments/:path*",
  ],
};
