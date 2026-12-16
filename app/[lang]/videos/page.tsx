import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type Recording = {
  id: number; title: string; description: string; organizer: string;
  start_at: string; timezone: string; event_format: string;
  country: string | null; modalities: string[]; recording_url: string;
  event_url: string;
};

async function getRecordings(): Promise<Recording[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title,description,organizer,start_at,timezone,event_format,country,
        modalities,recording_url,event_url
      FROM pcell_events
      WHERE status='published' AND recording_url IS NOT NULL AND recording_url <> ''
      ORDER BY start_at DESC
      LIMIT 500
    `;
    return (rows as unknown as Recording[]).filter(isCgtRelevantEvent).slice(0,200);
  } catch (error) {
    console.error("[PCELL] Video library unavailable", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "کتابخانه ویدئویی و آرشیو وبینارها | PCELL" : "Scientific Video Library & Webinar Replays | PCELL",
    description: fa
      ? "آرشیو قابل جست‌وجوی ضبط وبینارها، کنفرانس‌ها، ژورنال کلاب‌ها و نشست‌های تخصصی سلول‌درمانی و ژن‌درمانی."
      : "Searchable archive of cell and gene therapy webinar recordings, conference talks, journal clubs and expert sessions.",
    alternates: { canonical: `/${lang}/videos`, languages: { fa: "/fa/videos", en: "/en/videos" } }
  };
}

export default async function ScientificVideoLibrary({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ q?: string; format?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const filters = await searchParams;
  const query = (filters.q || "").trim().slice(0, 100).toLocaleLowerCase();
  const format = ["online", "hybrid", "in-person"].includes(filters.format || "") ? filters.format : "all";
  const all = await getRecordings();
  const records = all.filter((item) => {
    const text = [item.title,item.description,item.organizer,item.country || "",...(item.modalities || [])].join(" ").toLocaleLowerCase();
    const f = (item.event_format || "").toLowerCase().replaceAll("_", "-");
    return (!query || text.includes(query)) && (format === "all" || f === format || (format === "in-person" && ["onsite","physical"].includes(f)));
  });
  const date = (value: string, timezone: string) => new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", {
    dateStyle: "long", timeZone: timezone || "UTC"
  }).format(new Date(value));

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/live`}>← {fa ? "مرکز کنفرانس ویدئویی" : "Video conference center"}</Link>
        <p className="eyebrow">PCELL / SCIENTIFIC VIDEO LIBRARY</p>
        <h1>{fa ? "کتابخانه ویدئویی علمی" : "Scientific Video Library"}</h1>
        <p className="intel-sub">{fa
          ? "آرشیو ضبط‌های منتشرشده وبینارها، کنگره‌ها، ژورنال کلاب‌ها و نشست‌های تخصصی جامعه PCELL؛ با امکان جست‌وجو و فیلتر."
          : "A searchable archive of published webinars, congress talks, journal clubs and expert sessions from the PCELL community."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/videos`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "ضبط‌های منتشرشده" : "Published recordings"}</span><strong>{records.length}</strong></div>
      <div><span>{fa ? "همه ضبط‌های بازیابی‌شده" : "Total indexed recordings"}</span><strong>{all.length}</strong></div>
      <div><span>{fa ? "زبان پلتفرم" : "Platform language"}</span><strong>{fa ? "فارسی / انگلیسی" : "Bilingual"}</strong></div>
    </section>

    <form method="get" action={`/${lang}/videos`} className="intel-record" style={{ marginTop: 18, marginBottom: 22, display: "flex", flexWrap: "wrap", alignItems: "end", gap: 12 }}>
      <label style={{ flex: "1 1 260px", display: "grid", gap: 6 }}>
        <span>{fa ? "جست‌وجوی عنوان، برگزارکننده یا موضوع" : "Search title, organizer or topic"}</span>
        <input name="q" type="search" defaultValue={filters.q || ""} placeholder={fa ? "مثلاً CAR-T، MSC، ژورنال کلاب..." : "e.g. CAR-T, MSC, journal club..."} style={{ width: "100%", minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border, #64748b)", background: "transparent", color: "inherit" }} />
      </label>
      <label style={{ flex: "0 1 220px", display: "grid", gap: 6 }}>
        <span>{fa ? "قالب رویداد" : "Event format"}</span>
        <select name="format" defaultValue={format} style={{ width: "100%", minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border, #64748b)", background: "transparent", color: "inherit" }}>
          <option value="all">{fa ? "همه قالب‌ها" : "All formats"}</option>
          <option value="online">{fa ? "آنلاین" : "Online"}</option>
          <option value="hybrid">{fa ? "ترکیبی" : "Hybrid"}</option>
          <option value="in-person">{fa ? "حضوری" : "In person"}</option>
        </select>
      </label>
      <button type="submit" className="primary-cta" style={{ minHeight: 42, cursor: "pointer" }}>{fa ? "جست‌وجو" : "Search"}</button>
      <Link href={`/${lang}/videos`} className="secondary-cta" style={{ minHeight: 42, display: "inline-flex", alignItems: "center" }}>{fa ? "پاک‌کردن" : "Clear"}</Link>
    </form>

    {records.length ? <div className="trial-intel-grid">
      {records.map((item) => <article className="intel-record" key={item.id}>
        <div className="intel-record-meta">
          <span>{fa ? "ضبط تأییدشده جامعه PCELL" : "Published PCELL community replay"}</span>
          <time>{date(item.start_at, item.timezone)}</time>
        </div>
        <h2>{item.title}</h2>
        <p>{item.description.slice(0, 650)}{item.description.length > 650 ? "…" : ""}</p>
        <div className="feed-source">{item.organizer}{item.country ? " · " + item.country : ""}{item.modalities?.length ? " · " + item.modalities.join(" / ") : ""}</div>
        <p style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 14 }}>
          <a href={item.recording_url} target="_blank" rel="noopener noreferrer">{fa ? "تماشای ضبط" : "Watch recording"} ↗</a>
          <a href={item.event_url} target="_blank" rel="noopener noreferrer">{fa ? "اطلاعات رویداد" : "Event details"} ↗</a>
        </p>
      </article>)}
    </div> : <div className="intel-empty">
      {all.length
        ? (fa ? "با این عبارت یا قالب، ضبطی پیدا نشد. فیلترها را تغییر دهید." : "No recordings match this search or format. Try changing the filters.")
        : (fa ? "هنوز ضبط ویدئویی منتشرشده‌ای در آرشیو جامعه PCELL ثبت نشده است. برگزارکنندگان می‌توانند هنگام ثبت رویداد، لینک ضبط عمومی و مجاز را ارسال کنند." : "No published community recordings are indexed yet. Organizers can submit a public, authorized replay link with their event.") }
      <p><Link href={`/${lang}/events#submit-event`}>{fa ? "ارسال رویداد یا لینک ضبط" : "Submit an event or recording"} →</Link></p>
    </div>}

    <p className="intel-disclaimer" style={{ marginTop: 24 }}>
      {fa
        ? "PCELL میزبان فایل‌های ویدئویی نیست؛ این آرشیو فقط پیوندهای ضبط عمومی که توسط برگزارکننده ارائه و پس از بررسی منتشر شده‌اند را فهرست می‌کند. حق نشر، مجوز بازنشر و دسترسی را در منبع اصلی بررسی کنید."
        : "PCELL does not host video files. This archive lists only public replay links submitted by organizers and published after review. Verify copyright, redistribution permission and access terms at the original source."}
    </p>
  </main>;
}
