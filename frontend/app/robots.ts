import { origin } from "@/lib/routes";
export const dynamic = "force-static";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: origin + "/sitemap.xml",
  };
}
