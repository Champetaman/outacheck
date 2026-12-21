import { catalog } from "@/lib/data";
import { origin, publicPaths } from "@/lib/routes";
export const dynamic = "force-static";
export default function sitemap() {
  return publicPaths(catalog).map((path) => ({ url: origin + path }));
}
