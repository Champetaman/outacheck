import { pages, type Market, type Section } from "@/lib/routes";
import { Dashboard } from "@/components/dashboard";
import { Information } from "@/components/information";
export function generateStaticParams() {
  return Object.keys(pages).map((section) => ({ section }));
}
type Props = { params: Promise<{ market: Market; section: Section }> };
export async function generateMetadata({ params }: Props) {
  const { market, section } = await params;
  return {
    title: pages[section],
    alternates: { canonical: "/" + market + "/" + section + "/" },
  };
}
export default async function Page({ params }: Props) {
  const { market, section } = await params;
  return ["services", "incidents", "reliability", "history"].includes(
    section,
  ) ? (
    <Dashboard section={section} />
  ) : (
    <Information market={market} section={section} />
  );
}
