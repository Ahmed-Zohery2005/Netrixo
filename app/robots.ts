import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/seller", "/courier", "/account", "/checkout", "/cart", "/order", "/api"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
