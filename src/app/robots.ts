import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/queries";
import { siteUrl } from "@/lib/site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = siteUrl();
  const settings = await getSettings();
  if (settings && !settings.seoIndex) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/item",
          "/item/",
          "/*?*item",
          "/*?item",
          "/wp-admin",
          "/wp-login.php",
          "/wp-content/",
          "/wp-includes/",
          "/xmlrpc.php",
          "/feed",
          "/feed/",
          "/category/",
          "/tag/",
          "/author/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
