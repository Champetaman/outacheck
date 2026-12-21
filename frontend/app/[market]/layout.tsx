import { markets } from "@/lib/routes";
import { Shell } from "@/components/shell";

export function generateStaticParams() {
  return markets.map((market) => ({ market }));
}

export default async function MarketLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ market: string }>;
}) {
  return (
    <Shell market={(await params).market === "au" ? "au" : "global"}>
      {children}
    </Shell>
  );
}
