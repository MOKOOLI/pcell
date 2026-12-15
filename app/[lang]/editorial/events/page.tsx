import { notFound } from "next/navigation";
import { langs } from "@/lib/i18n";
import EditorialEvents from "@/components/EditorialEvents";
import "@/app/events.css";
export const dynamic = "force-dynamic";
export default async function EditorialEventsPage({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as "fa"|"en")) notFound();
 return <EditorialEvents />;
}
