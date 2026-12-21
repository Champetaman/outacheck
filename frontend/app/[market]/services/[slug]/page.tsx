import { catalog } from "@/lib/data";
import { Detail } from "@/components/dashboard";
import { availableIn, type Market } from "@/lib/routes";
export function generateStaticParams({
  params,
}: {
  params: { market: string };
}) {
  return catalog
    .filter((s) => availableIn(params.market, s))
    .map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ market: Market; slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { market, slug } = await params;
  return {
    title: catalog.find((p) => p.slug === slug)?.name + " service status",
    alternates: { canonical: "/" + market + "/services/" + slug + "/" },
  };
}
export default async function Page({ params }: Props) {
  return <Detail slug={(await params).slug} />;
}
