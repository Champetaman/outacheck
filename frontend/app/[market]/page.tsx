import { Dashboard } from "@/components/dashboard";
import { origin, type Market } from "@/lib/routes";

type Props = { params: Promise<{ market: Market }> };

export async function generateMetadata({ params }: Props) {
  const { market } = await params;
  return {
    title:
      market === "au" ? "Australian service status" : "Global service status",
  };
}
export default async function Home({ params }: Props) {
  const { market } = await params;
  return (
    <>
      {/* The entry redirect omits the slash used by section URLs. */}
      <link rel="canonical" href={origin + "/" + market} />
      <Dashboard />
    </>
  );
}
