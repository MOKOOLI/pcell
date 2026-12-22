import Link from "next/link";
import { notFound } from "next/navigation";
import { langs } from "@/lib/i18n";
import EditorialEvents from "@/components/EditorialEvents";
import "@/app/events.css";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت تحریریه رویدادهای علمی" : "Scientific Events Editorial Manager", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function EditorialEventsPage({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as "fa"|"en")) notFound();
 return <div dir={lang==="fa"?"rtl":"ltr"} lang={lang}><div className="intel-wrap" style={{paddingBottom:0}}><header className="intel-header"><div><p className="eyebrow">PCELL / EDITORIAL EVENTS</p><p className="intel-sub">{lang==="fa"?"مدیریت رویدادهای علمی":"Scientific event moderation"}</p></div><Link className="intel-lang" href={`/${lang==="fa"?"en":"fa"}/editorial/events`}>{lang==="fa"?"English":"فارسی"}</Link></header></div><EditorialEvents lang={lang as "fa"|"en"} /></div>;
}
