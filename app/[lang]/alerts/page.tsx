import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import LocalTrialWatchlist from "@/components/LocalTrialWatchlist";

export const revalidate = 300;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type Event = {
  id: number;
  nct_id: string;
  title: string;
  source_url: string;
  change_type: string;
  previous_data: Record<string, unknown>;
  current_data: Record<string, unknown>;
  detected_at: string;
};

async function getEvents(): Promise<Event[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    return await sql`
      SELECT id,nct_id,title,source_url,change_type,previous_data,current_data,detected_at
      FROM trial_change_events
      ORDER BY detected_at DESC
      LIMIT 100
    ` as Event[];
  } catch {
    return [];
  }
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/alerts", titleFa: "پایش تغییرات کارآزمایی‌های بالینی | PCELL", titleEn: "Clinical Trial Change Monitor | PCELL", descriptionFa: "تغییرات ثبت‌شده در کارآزمایی‌های سلول‌درمانی و ژن‌درمانی را با پیوند به رکوردهای اصلی و منشأ هر رویداد دنبال کنید.", descriptionEn: "Monitor recorded changes in cell and gene therapy clinical trials, with links to original registry records and event provenance." });
}

export default async function Alerts({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const events = await getEvents();

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / CHANGE MONITOR</p>
        <h1>{fa ? "پایش تغییرات کارآزمایی‌ها" : "Clinical Trial Change Monitor"}</h1>
        <p className="intel-sub">{fa
          ? "تاریخچه تغییرات ثبت‌شده از زمان فعال‌سازی پایش؛ هر رویداد به رکورد اصلی ClinicalTrials.gov پیوند دارد."
          : "Observed record changes since monitoring was enabled. Every event links back to the original ClinicalTrials.gov record."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/alerts`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa ? "تغییرات ثبت‌شده" : "Recorded changes"}</span><strong>{events.length}</strong></div>
      <div><span>{fa ? "بازه نمایش" : "Display window"}</span><strong>{fa ? "۱۰۰ رویداد اخیر" : "Latest 100"}</strong></div>
      <div><span>{fa ? "منبع" : "Source"}</span><strong>ClinicalTrials.gov</strong></div>
    </section>
    <LocalTrialWatchlist events={events} fa={fa} />
    <p className="intel-disclaimer">{fa
      ? "این سامانه تغییرات قابل مشاهده در رکوردهای ذخیره‌شده را از زمان شروع Snapshot ثبت می‌کند؛ تاریخچه پیش از فعال‌سازی قابل بازیابی نیست و خلاصه رکورد لزوماً تغییر یک فیلد منفرد را اثبات نمی‌کند."
      : "This monitor records changes in stored study records from the first snapshot onward. Earlier history cannot be reconstructed, and a changed summary is not proof of a single-field change in the upstream registry."}</p>
  </main>;
}
