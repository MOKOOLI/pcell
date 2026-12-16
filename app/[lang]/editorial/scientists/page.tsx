import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import EditorialScientists from "@/components/EditorialScientists";
import "@/app/events.css";

export const dynamic = "force-dynamic";

export default async function EditorialScientistsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  return <EditorialScientists />;
}
