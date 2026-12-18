import { notFound, redirect } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export default async function InvestorsIndex({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  // Keep one canonical investor dataset and avoid a second, divergent directory.
  redirect(`/${lang}/investments`);
}
