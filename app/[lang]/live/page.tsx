import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import LiveSessionRoom from "@/components/LiveSessionRoom";
import EventCommunityActions from "@/components/EventCommunityActions";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";
import "@/app/events.css";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type Session = {
  id: number; title: string; description: string; organizer: string;
  start_at: string; end_at: string | null; timezone: string;
  event_format: string; country: string | null; modalities: string[];
  event_url: string; registration_url: string | null;
  meeting_url: string | null; recording_url: string | null;
};

async function getSessions(): Promise<Session[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title,description,organizer,start_at,end_at,timezone,event_format,country,
        modalities,event_url,registration_url,meeting_url,recording_url
      FROM pcell_events
      WHERE status='published' AND event_format IN ('online','hybrid')
      ORDER BY start_at ASC
      LIMIT 300
    `;
    return (rows as unknown as Session[]).filter(isCgtRelevantEvent).slice(0,100);
  } catch (error) {
    console.error("[PCELL] Video conference sessions unavailable", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "مرکز کنفرانس ویدئویی و وبینار | PCELL" : "Video Conference & Webinar Center | PCELL",
    description: fa
      ? "مرکز نشست‌های تصویری تخصصی، وبینارها، ثبت‌نام، پرسش‌وپاسخ علمی و آرشیو جلسات سلول‌درمانی و ژن‌درمانی."
      : "A dedicated hub for cell and gene therapy video conferences, webinars, registration, scientific Q&A and session recordings.",
    alternates: { canonical: `/${lang}/live`, languages: { fa: "/fa/live", en: "/en/live" } }
  };
}

export default async function LiveConferenceCenter({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sessions = await getSessions();
  const now = Date.now();
  const upcoming = sessions.filter((s) => new Date(s.start_at).getTime() >= now);
  const past = sessions.filter((s) => new Date(s.start_at).getTime() < now);
  const formatDate = (s: Session) => new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", {
    dateStyle: "long", timeStyle: "short", timeZone: s.timezone || "UTC"
  }).format(new Date(s.start_at));

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / VIDEO CONFERENCE CENTER</p>
        <h1>{fa ? "مرکز کنفرانس ویدئویی و وبینار" : "Video Conference & Webinar Center"}</h1>
        <p className="intel-sub">{fa
          ? "فضای اختصاصی برای کنگره‌های آنلاین، ارائه‌های علمی، ژورنال کلاب، میزگردهای صنعتی و نشست‌های زنده جامعه جهانی سلول‌درمانی و ژن‌درمانی."
          : "A dedicated space for online congresses, scientific presentations, journal clubs, industry roundtables and live sessions across the global cell and gene therapy community."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/live`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "نشست‌های آینده" : "Upcoming sessions"}</span><strong>{upcoming.length}</strong></div>
      <div><span>{fa ? "آرشیو نشست‌ها" : "Past sessions"}</span><strong>{past.length}</strong></div>
      <div><span>{fa ? "اتاق دارای لینک جلسه" : "Sessions with meeting links"}</span><strong>{sessions.filter(s => !!s.meeting_url).length}</strong></div>
      <div><span>{fa ? "ضبط‌های در دسترس" : "Recordings available"}</span><strong>{sessions.filter(s => !!s.recording_url).length}</strong></div>
    </section>

    <section className="intel-record" style={{ marginTop: 18, marginBottom: 28 }}>
      <p className="eyebrow">PCELL LIVE · MEETING TECHNOLOGY</p>
      <h2>{fa ? "اتاق‌های جلسه و ابزارهای برگزاری" : "Meeting rooms & conferencing tools"}</h2>
      <p className="intel-sub">{fa
        ? "برای نشست‌های جامعه PCELL، در صورت نداشتن لینک اختصاصی برگزارکننده، اتاق Jitsi رایگان ایجاد می‌شود. لینک‌های امن HTTPS سرویس‌های دیگر نیز قابل ثبت هستند."
        : "PCELL community sessions receive a free Jitsi room when the organizer does not provide one. Secure HTTPS meeting links from other providers can also be submitted."}</p>
      <div className="pipeline-meta"><span>Jitsi Meet · embedded room</span><span>Zoom · organizer link</span><span>Google Meet · organizer link</span><span>Microsoft Teams · organizer link</span></div>
      <p className="intel-disclaimer">{fa
        ? "Jitsi عمومی، سرویس شخص ثالث است و زیرساخت اختصاصی PCELL محسوب نمی‌شود. دوربین و میکروفون فقط پس از اقدام کاربر و اجازه مرورگر فعال می‌شوند. اطلاعات بیمار، داده شخصی حساس یا محتوای محرمانه را در اتاق عمومی مطرح نکنید."
        : "Public Jitsi is a third-party service, not PCELL-hosted infrastructure. Camera and microphone access starts only after the user chooses to join and grants browser permission. Do not share patient information, sensitive personal data or confidential content in public rooms."}</p>
      <p style={{ display: "flex", flexWrap: "wrap", gap: 16 }}><Link href={`/${lang}/events#submit-event`}>{fa ? "پیشنهاد برگزاری وبینار یا کنفرانس" : "Propose a webinar or conference"} ↗</Link><Link href={`/${lang}/videos`}>{fa ? "ورود به کتابخانه ویدئویی علمی" : "Explore the scientific video library"} ↗</Link></p>
    </section>

    <div className="intel-section-head"><div><p className="eyebrow">UPCOMING · LIVE ACCESS</p><h2>{fa ? "نشست‌های پیش‌رو" : "Upcoming live sessions"}</h2></div><span>{upcoming.length}</span></div>
    {upcoming.length ? <div className="trial-intel-grid">{upcoming.map((s) => <article className="intel-record" key={s.id}>
      <div className="intel-record-meta"><span>{s.event_format === "hybrid" ? (fa ? "حضوری و آنلاین" : "Hybrid") : (fa ? "آنلاین" : "Online")}</span><time>{formatDate(s)}</time></div>
      <h3>{s.title}</h3><p>{s.description.slice(0, 600)}</p>
      <div className="feed-source">{s.organizer}{s.country ? " · " + s.country : ""}{s.modalities?.length ? " · " + s.modalities.join(" / ") : ""}</div>
      <div className="pipeline-meta" style={{ marginTop: 12 }}>
        {s.meeting_url && <span>{fa ? "لینک جلسه آماده" : "Meeting link available"}</span>}
        {s.recording_url && <span>{fa ? "ضبط موجود" : "Recording available"}</span>}
      </div>
      <p style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 14 }}>
        <a href={s.event_url} target="_blank" rel="noopener noreferrer">{fa ? "اطلاعات رسمی" : "Official details"} ↗</a>
        {s.registration_url && <a href={s.registration_url} target="_blank" rel="noopener noreferrer">{fa ? "ثبت‌نام" : "Register"} ↗</a>}
        {s.recording_url && <a href={s.recording_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده ضبط" : "Watch recording"} ↗</a>}
      </p>
      {s.meeting_url && <LiveSessionRoom meetingUrl={s.meeting_url} fa={fa} />}
      <EventCommunityActions eventId={s.id} fa={fa} />
    </article>)}</div> : <div className="intel-empty">{fa
      ? "هنوز نشست آنلاین یا ترکیبی تأییدشده‌ای برای نمایش وجود ندارد. پیشنهادهای جدید پس از بررسی سردبیری منتشر می‌شوند."
      : "No approved online or hybrid sessions are available yet. New submissions appear after editorial review."}</div>}

    <div className="intel-section-head" style={{ marginTop: 34 }}><div><p className="eyebrow">REPLAYS · RECORDINGS</p><h2>{fa ? "آرشیو ضبط جلسات" : "Session recordings"}</h2></div><span>{past.filter(s => !!s.recording_url).length}</span></div>
    {past.filter(s => !!s.recording_url).length ? <div className="trial-intel-grid">{past.filter(s => !!s.recording_url).map(s => <article className="intel-record" key={"replay-"+s.id}>
      <div className="intel-record-meta"><span>{fa ? "ضبط جلسه" : "Session replay"}</span><time>{formatDate(s)}</time></div>
      <h3>{s.title}</h3><p>{s.organizer}</p>
      <a href={s.recording_url!} target="_blank" rel="noopener noreferrer">{fa ? "تماشای ویدئو" : "Watch recording"} ↗</a>
    </article>)}</div> : <div className="intel-empty">{fa
      ? "ضبطی برای نمایش ثبت نشده است؛ برگزارکننده می‌تواند لینک ضبط را هنگام ثبت یا از طریق تیم سردبیری اضافه کند."
      : "No recordings have been submitted yet. Organizers can provide a replay link with their event submission or through the editorial team."}</div>}

    <p className="intel-disclaimer">{fa
      ? "این مرکز فهرست نشست‌های تأییدشده جامعه PCELL را نمایش می‌دهد؛ به معنی میزبانی اختصاصی ویدئو، ضبط خودکار یا پخش زنده داخلی نیست. پخش و ضبط به سرویس و لینک برگزارکننده وابسته است."
      : "This center lists approved PCELL community sessions. It does not imply PCELL-hosted video infrastructure, automatic recording or an internally operated broadcast service; live access and replays depend on organizer-provided services and links."} <Link href={`/${lang}/events`}>{fa ? "تقویم کامل رویدادها" : "Full events calendar"} ↗</Link></p>
  </main>;
}
