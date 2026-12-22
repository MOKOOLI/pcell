import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import AgendaManager from "@/components/EditorialAgendaManager";

export const dynamic = "force-dynamic";


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت دستورکار نشست" : "Conference Session Agenda Manager", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function EditorialAgendaPage({params}:{params:Promise<{lang:string;eventId:string}>}) {
  const {lang,eventId}=await params;
  if(!langs.includes(lang as Lang))notFound();
  const id=Number(eventId);
  if(!Number.isSafeInteger(id)||id<1)notFound();
  const fa=lang==="fa";
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}/editorial/events`}>← {fa?"مدیریت رویدادها":"Event moderation"}</Link><p className="eyebrow">PCELL / EDITORIAL STUDIO</p><h1>{fa?"مدیریت برنامه علمی":"Scientific agenda editor"}</h1><p className="intel-sub">{fa?"مدیریت نشست‌ها، سخنرانان، اتاق‌ها و لینک‌های رسمی کنفرانس.":"Manage conference sessions, speakers, rooms and official meeting links."}</p></div>
      <Link className="intel-lang" href={`/${fa?"en":"fa"}/editorial/events/${id}/agenda`}>{fa?"English":"فارسی"}</Link>
    </header>
    <AgendaManager eventId={id} fa={fa}/>
    <p className="intel-disclaimer">{fa?"جلسات جدید ابتدا به‌صورت پیش‌نویس ذخیره می‌شوند. فقط پس از بازبینی مدیر می‌توان آن‌ها را منتشر کرد. لینک‌های جلسه باید HTTPS باشند.":"New sessions are saved as drafts. An administrator must review and publish them. Meeting and resource links must use HTTPS."}</p>
  </main>;
}
