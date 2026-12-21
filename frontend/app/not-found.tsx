import { Shell, Link } from "@/components/shell";
export default function Missing() {
  return (
    <Shell market="global" missing>
      <section className="prose">
        <h1>Page not found</h1>
        <Link href="/">Check service status</Link>
      </section>
    </Shell>
  );
}
