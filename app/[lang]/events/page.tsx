import { cleanImportedText } from "@/lib/html-entities.mjs";
import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import EventSubmissionForm from "@/components/EventSubmissionForm";
import EventCommunityActions from "@/components/EventCommunityActions";
import LiveSessionRoom from "@/components/LiveSessionRoom";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";
import "@/app/events.css";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/events",
    titleFa: "رویدادها و کنفرانس‌های علمی سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Cell & Gene Therapy Conferences & Scientific Events | PCELL",
    descriptionFa: "رصد کنفرانس‌ها، کنگره‌ها، کارگاه‌ها، وبینارها و نشست‌های علمی حضوری و آنلاین در حوزه سلول‌درمانی و ژن‌درمانی.",
    descriptionEn: "Track conferences, congresses, workshops, webinars and scientific meetings across cell and gene therapy.",
  });
}

type CommunityEvent = { id:number; title:string; description:string; organizer:string; start_at:string; end_at:string|null; timezone:string; event_format:string; venue:string|null; country:string|null; modalities:string[]; event_url:string; registration_url:string|null; meeting_url:string|null; recording_url:string|null; };

type EventRecord = {
  id: number;
  title_en: string;
  summary_en: string | null;
  original_url: string;
  source_name: string | null;
  published_at: string | null;
  tags: string[];
};

/**
 * Small, Neon-independent safety net. Every item below was checked against an
 * organizer-owned page or prospectus on 2026-12-26. These are official listings,
 * not a guarantee that dates or registration details cannot change.
 */
const OFFICIAL_FALLBACK_EVENTS: EventRecord[] = [
  {
    id: -20270121,
    title_en: "ISGCT 2nd Annual Conference 2027",
    summary_en: "21–22 January 2027 · Killashee Hotel, Naas, County Kildare, Ireland. The Irish Society for Gene and Cell Therapy's official 2027 conference prospectus lists these dates and venue.",
    original_url: "https://isgct.ie/wp-content/uploads/2026/05/ISGCT2027-SE-Prospectus-.pdf",
    source_name: "Irish Society for Gene and Cell Therapy (ISGCT)",
    published_at: null,
    tags: ["event-type:conference", "event-date:2027-01-21", "event-source:official-organizer", "event-checked:2026-12-26"],
  },
  {
    id: -20270114,
    title_en: "2027 Solaris Symposium – Stem Cell Science and Regenerative Medicine",
    summary_en: "14–17 January 2027 · Grand Hyatt Hong Kong. Listed on the official TERMIS event page; confirm current programme and registration with the organizer.",
    original_url: "https://termis.org/meeting/solaris-symposium-stem-cells-and-regenerative-medicine",
    source_name: "Tissue Engineering and Regenerative Medicine International Society (TERMIS)",
    published_at: null,
    tags: ["event-type:symposium", "event-date:2027-01-14", "event-source:official-organizer", "event-checked:2026-12-26"],
  },
  {
    id: -20270503,
    title_en: "ASGCT 2027 Annual Meeting",
    summary_en: "3–7 May 2027 · Pennsylvania Convention Center, Philadelphia, Pennsylvania, USA. Registration is open on the official meeting website.",
    original_url: "https://annualmeeting.asgct.org/",
    source_name: "American Society of Gene & Cell Therapy (ASGCT)",
    published_at: null,
    tags: ["event-type:conference", "event-date:2027-05-03", "event-source:official-organizer", "event-checked:2026-12-26"],
  },
  {
    id: -20271017,
    title_en: "8th TERMIS World Congress 2027",
    summary_en: "17–20 October 2027 · Shanghai International Convention Center, Shanghai, China. Dates and venue are listed on the official TERMIS congress page.",
    original_url: "https://termis.org/meeting/8th-termis-world-congress-shanghai-china",
    source_name: "Tissue Engineering and Regenerative Medicine International Society (TERMIS)",
    published_at: null,
    tags: ["event-type:congress", "event-date:2027-10-17", "event-source:official-organizer", "event-checked:2026-12-26"],
  },
  {
    id: -20271026,
    title_en: "ESGCT 34th Annual Congress 2027",
    summary_en: "26–29 October 2027 · Copenhagen, Denmark. Dates and location appear in the European Society's official upcoming-events calendar.",
    original_url: "https://www.esgct.eu/upcoming-events",
    source_name: "European Society of Gene and Cell Therapy (ESGCT)",
    published_at: null,
    tags: ["event-type:congress", "event-date:2027-10-26", "event-source:official-organizer", "event-checked:2026-12-26"],
  },
];

async function getEvents(): Promise<{ events: EventRecord[]; available: boolean }> {
  if (!process.env.DATABASE_URL) return { events: [], available: false };
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title_en,summary_en,original_url,source_name,published_at,tags
      FROM news_items
      WHERE status='published'
        AND tags && ARRAY[
          'event-type:event','event-type:conference','event-type:webinar',
          'event-type:workshop','event-type:symposium','event-type:meeting',
          'event-type:congress','event-type:seminar','event-type:summit',
          'event-type:annual-meeting','event-type:scientific-meeting'
        ]::text[]
      ORDER BY published_at DESC NULLS LAST
      LIMIT 100
    `;
    return { events: (rows as unknown as EventRecord[]).filter(isCgtRelevantEvent).map((row) => ({ ...row, title_en: cleanImportedText(row.title_en), summary_en: row.summary_en ? cleanImportedText(row.summary_en) : null, source_name: row.source_name ? cleanImportedText(row.source_name) : null })), available: true };
  } catch (error) {
    console.error("[PCELL] Indexed events unavailable", error instanceof Error ? error.name : "UnknownError");
    return { events: [], available: false };
  }
}

async function getCommunityEvents(): Promise<{ events: CommunityEvent[]; available: boolean }> {
  if (!process.env.DATABASE_URL) return { events: [], available: false };
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title,description,organizer,start_at,end_at,timezone,event_format,venue,country,
        modalities,event_url,registration_url,meeting_url,recording_url
      FROM pcell_events
      WHERE status='published'
        AND COALESCE(reviewed_by,'') <> 'PCELL automated video collector'
      ORDER BY start_at ASC LIMIT 100
    `;
    return { events: (rows as unknown as CommunityEvent[]).filter(isCgtRelevantEvent), available: true };
  } catch (error) {
    console.error("[PCELL] Community events unavailable", error instanceof Error ? error.name : "UnknownError");
    return { events: [], available: false };
  }
}

export default async function Events({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string; format?: string }> }) {
  const { lang } = await params;
  const filters = await searchParams;
  const query = (filters.q || "").trim().toLocaleLowerCase();
  const format = ["online", "hybrid", "in-person"].includes(filters.format || "") ? filters.format : "all";
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const [eventResult, communityEventResult] = await Promise.all([getEvents(), getCommunityEvents()]);
  const usingOfficialFallback = !eventResult.available;
  const allEvents = eventResult.available ? eventResult.events : OFFICIAL_FALLBACK_EVENTS;
  const allCommunityEvents = communityEventResult.events;
  // The official-source fallback keeps the calendar useful without implying that
  // Neon-backed community submissions or the indexed database are available.
  const eventsAvailable = eventResult.available || usingOfficialFallback;
  const communityEventsAvailable = communityEventResult.available;
  const matchesQuery = (value: string) => !query || value.toLocaleLowerCase().includes(query);
  const events = allEvents.filter((event) => {
    const online = event.tags.some((tag) => /webinar|online|virtual|live/i.test(tag));
    const inPerson = event.tags.some((tag) => /in-person|onsite|physical/i.test(tag));
    const hybrid = event.tags.some((tag) => /hybrid/i.test(tag)) || (online && inPerson);
    const matchesFormat = format === "all" || (format === "online" && online) || (format === "in-person" && inPerson) || (format === "hybrid" && hybrid);
    return matchesFormat && matchesQuery([event.title_en, event.summary_en || "", event.source_name || "", ...event.tags].join(" "));
  });
  const communityEvents = allCommunityEvents.filter((event) => {
    const normalizedFormat = event.event_format.toLowerCase().replaceAll("_", "-");
    const matchesFormat = format === "all" || normalizedFormat === format || (format === "in-person" && ["onsite", "physical"].includes(normalizedFormat));
    return matchesFormat && matchesQuery([event.title, event.description, event.organizer, event.country || "", ...event.modalities].join(" "));
  });
  const now = new Date().toISOString().slice(0, 10);
  const eventDate = (event: EventRecord) => (event.tags || []).find((tag) => tag.startsWith("event-date:"))?.slice("event-date:".length) || null;
  const upcoming = events.filter((event) => eventDate(event) && eventDate(event)! >= now).sort((a,b) => (eventDate(a) || "9999-12-31").localeCompare(eventDate(b) || "9999-12-31"));
  const archive = events.filter((event) => eventDate(event) && eventDate(event)! < now).sort((a,b) => (eventDate(b) || "0001-01-01").localeCompare(eventDate(a) || "0001-01-01"));
  const undated = events.filter((event) => !eventDate(event));
  const date = (value: string | null) => value
    ? new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "long" }).format(new Date(value + (value.length === 10 ? "T12:00:00Z" : "")))
    : (fa ? "تاریخ برگزاری مشخص نشده" : "Event date not specified");
  const isOnline = (tags: string[]) => tags.some((tag) => /webinar|online|virtual|live/i.test(tag));
  const title = (event: EventRecord) => event.title_en;
  const summary = (event: EventRecord) => event.summary_en || (fa
    ? "برای مشاهده جزئیات، برنامه و نحوه ثبت‌نام به منبع اصلی رویداد مراجعه کنید."
    : "Visit the original event source for details, agenda and registration information.");

  const card = (event: EventRecord, archived = false) => (
    <article className="intel-record" key={event.id}>
      <div className="intel-record-meta">
        <span>{isOnline(event.tags) ? (fa ? "رویداد آنلاین" : "Online event") : (fa ? "رویداد علمی" : "Scientific event")}</span>
        <time>{date(eventDate(event))}</time>
      </div>
      <h3>{title(event)}</h3>
      <p>{summary(event).slice(0, 520)}</p>
      <div className="feed-source">{event.source_name || "PCELL Events"} · {(event.tags || []).filter((tag) => /event-|webinar|conference|workshop|symposium/i.test(tag)).slice(0, 4).join(" · ")}</div>
      {(event.tags || []).includes("event-source:official-organizer") && <p className="intel-disclaimer" style={{ marginTop: 10 }}>{fa ? "درج‌شده در منبع رسمی برگزارکننده · بررسی منبع: ۶ دی ۱۴۰۵ · تاریخ برگزاری را پیش از اقدام دوباره بررسی کنید." : "Listed by the official organizer · source checked: 26 Dec 2026 · reconfirm the schedule before making plans."}</p>}
      <p style={{ marginTop: 14 }}>
        <a href={event.original_url} target="_blank" rel="noopener noreferrer">
          {archived ? (fa ? "مشاهده اطلاعات رویداد" : "View event details") : (fa ? "جزئیات و ثبت‌نام / ورود" : "Details & registration / join")} ↗
        </a>
      </p>
    </article>
  );

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / EVENTS & LIVE SESSIONS</p>
        <h1>{fa ? "رویدادها و نشست‌های زنده" : "Events & Live Sessions"}</h1>
        <p className="intel-sub">{fa
          ? "تقویم تخصصی کنگره‌ها، وبینارها، کارگاه‌ها و نشست‌های حوزه سلول‌درمانی و ژن‌درمانی؛ همراه با مسیر دسترسی به ثبت‌نام و پخش آنلاین."
          : "A focused calendar of congresses, webinars, workshops and expert sessions across cell and gene therapy, with links to registration and online attendance."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/events`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    {(usingOfficialFallback || !communityEventsAvailable) && <div className="intel-disclaimer" role="status" style={{ marginTop: 18 }}>
      <b>{fa ? "نمایش نسخه پشتیبان رویدادها" : "Official-source event fallback"}</b>
      <p>{fa ? "اتصال پایگاه داده PCELL فعلاً در دسترس نیست. برای خالی نماندن تقویم، رویدادهای زیر از صفحات رسمی برگزارکنندگان و سندهای رسمی گردآوری و در ۶ دی ۱۴۰۵ بررسی شده‌اند. این فهرست جایگزین داده‌های جامعه PCELL نیست و جزئیات نهایی را پیش از ثبت‌نام در وب‌سایت برگزارکننده بررسی کنید." : "The PCELL database is temporarily unavailable. To keep the calendar useful, the listings below were checked against official organizer pages or prospectuses on 26 December 2026. This fallback does not replace PCELL community submissions; confirm final details with the organizer before registering."}</p>
      {!communityEventsAvailable && <p>{fa ? "ارسال‌ها و رویدادهای ثبت‌شده جامعه تا بازگشت اتصال پایگاه داده قابل نمایش نیستند." : "Database-backed community submissions cannot be displayed until database access returns."}</p>}
    </div>}
    <form method="get" action={`/${lang}/events`} className="intel-record" style={{ marginTop: 18, marginBottom: 22, display: "flex", flexWrap: "wrap", alignItems: "end", gap: 12 }}>
      <label style={{ flex: "1 1 260px", display: "grid", gap: 6 }}>
        <span>{fa ? "جست‌وجوی عنوان، برگزارکننده یا فناوری" : "Search title, organizer or modality"}</span>
        <input name="q" type="search" defaultValue={filters.q || ""} placeholder={fa ? "مثلاً CAR-T، ژن‌درمانی، ژورنال کلاب..." : "e.g. CAR-T, gene therapy, journal club..."} style={{ width: "100%", minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border, #64748b)", background: "transparent", color: "inherit" }} />
      </label>
      <label style={{ flex: "0 1 220px", display: "grid", gap: 6 }}>
        <span>{fa ? "نوع برگزاری" : "Event format"}</span>
        <select name="format" defaultValue={format} style={{ width: "100%", minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border, #64748b)", background: "transparent", color: "inherit" }}>
          <option value="all">{fa ? "همه انواع" : "All formats"}</option>
          <option value="online">{fa ? "آنلاین" : "Online"}</option>
          <option value="hybrid">{fa ? "ترکیبی" : "Hybrid"}</option>
          <option value="in-person">{fa ? "حضوری" : "In person"}</option>
        </select>
      </label>
      <button type="submit" className="primary-cta" style={{ minHeight: 42, cursor: "pointer" }}>{fa ? "اعمال فیلتر" : "Apply filters"}</button>
      <a href={`/${lang}/events`} className="secondary-cta" style={{ minHeight: 42, display: "inline-flex", alignItems: "center" }}>{fa ? "پاک‌کردن" : "Clear"}</a>
    </form>
    <section className="intel-stats">
      <div><span>{fa ? "رویدادهای آینده در فهرست قابل‌نمایش" : "Upcoming listed events"}</span><strong>{eventsAvailable ? upcoming.length + (communityEventsAvailable ? communityEvents.filter((event) => new Date(event.start_at).getTime() >= Date.now()).length : 0) : "—"}</strong></div>
      <div><span>{fa ? "آرشیو رویدادها" : "Event archive"}</span><strong>{eventsAvailable ? archive.length + (communityEventsAvailable ? communityEvents.filter((event) => new Date(event.start_at).getTime() < Date.now()).length : 0) : "—"}</strong></div>
      <div><span>{fa ? "جلسات آنلاین شناسایی‌شده" : "Online sessions identified"}</span><strong>{eventsAvailable ? events.filter((event) => isOnline(event.tags)).length + (communityEventsAvailable ? communityEvents.filter((event) => event.event_format === "online" || event.event_format === "hybrid").length : 0) : "—"}</strong></div>
      <div><span>{fa ? "زبان پلتفرم" : "Workspace"}</span><strong>{fa ? "فارسی / انگلیسی" : "Bilingual"}</strong></div>
    </section>

    <section className="intel-record" style={{ marginTop: 18, marginBottom: 28 }}>
      <p className="eyebrow">PCELL SCIENTIFIC NETWORK</p>
      <h2>{fa ? "شبکه پژوهشگران PCELL" : "PCELL Scientist Network"}</h2>
      <p className="intel-sub">{fa ? "پروفایل پژوهشگران و متخصصان تأییدشده را ببینید یا برای ایجاد پروفایل علمی درخواست دهید." : "Explore verified researcher profiles or request your own scientific profile."}</p>
      <p><Link href={`/${lang}/scientists`}>{fa ? "ورود به شبکه پژوهشگران" : "Explore the scientist network"} →</Link></p>
    </section>
    <section className="intel-record" style={{ marginTop: 18, marginBottom: 28 }}>
      <p className="eyebrow">PCELL LIVE · EXPERT EXCHANGE</p>
      <h2>{fa ? "نشست‌های تصویری تخصصی PCELL" : "PCELL Expert Live Sessions"}</h2>
      <p className="intel-sub">{fa
        ? "این فضا برای وبینارهای تخصصی، ارائه پژوهشگران، میزگردهای صنعتی و جلسات پرسش‌وپاسخ طراحی شده است. برای رویدادهای آنلاین و ترکیبی جامعه PCELL، در صورت نبود لینک برگزارکننده یک اتاق Jitsi رایگان ساخته می‌شود. امکاناتی مانند ثبت‌نام، مدیریت پرسش‌وپاسخ و ضبط جلسه به ابزار برگزارکننده و تنظیمات همان رویداد وابسته است و صرف ایجاد اتاق Jitsi تضمین‌کننده آن‌ها نیست."
        : "A dedicated space for scientific webinars, researcher presentations, industry roundtables and Q&A. Online and hybrid community events receive a free Jitsi room when no organizer meeting link is supplied. Registration, moderated Q&A and recording depend on the organizer's tools and the settings of each event; creating a Jitsi room alone does not guarantee those services."}</p>
      <div className="pipeline-meta">
        <span>Zoom</span><span>Google Meet</span><span>Microsoft Teams</span><span>Live stream & recordings</span>
      </div>
      <p className="intel-disclaimer">{fa
        ? "اتاق‌های Jitsi روی سرویس عمومی و خارج از زیرساخت PCELL اجرا می‌شوند. برای اطلاعات محرمانه بیمار یا داده‌های حساس استفاده نکنید و پیش از ورود، لینک برگزارکننده را بررسی کنید."
        : "Jitsi rooms run on a public third-party service, not on PCELL infrastructure. Do not share confidential patient information or sensitive data, and verify organizer links before joining."}</p>
    </section>

    <section className="intel-record" style={{ marginTop: 18, marginBottom: 28 }}>
      <p className="eyebrow">PCELL EVENT GOVERNANCE</p>
      <h2>{fa ? "چرخه تأیید و انتشار رویدادها" : "Event verification & publishing lifecycle"}</h2>
      <div className="trial-intel-grid" style={{ marginTop: 16 }}>
        <article className="intel-record"><div className="intel-record-meta"><span>01</span><span>PROPOSED</span></div><h3>{fa ? "پیشنهاد دریافت شد" : "Proposal received"}</h3><p>{fa ? "اطلاعات اولیه دریافت شده است؛ این مرحله به معنی تأیید یا انتشار رویداد نیست." : "Initial details have been received; this is not approval or publication."}</p></article>
        <article className="intel-record"><div className="intel-record-meta"><span>02</span><span>VERIFICATION</span></div><h3>{fa ? "راستی‌آزمایی" : "Under verification"}</h3><p>{fa ? "هویت برگزارکننده، ارتباط موضوع با حوزه CGT، تاریخ، منطقه زمانی و لینک رسمی باید بررسی شوند." : "Organizer identity, CGT relevance, date, time zone and official links must be checked."}</p></article>
        <article className="intel-record"><div className="intel-record-meta"><span>03</span><span>SCHEDULED</span></div><h3>{fa ? "تأیید و زمان‌بندی شد" : "Verified & scheduled"}</h3><p>{fa ? "فقط پس از تأیید انسانی و روشن‌بودن زمان و اطلاعات شرکت، رویداد در تقویم آینده قرار می‌گیرد." : "Only after human review and confirmation of schedule and attendance details is an event listed as upcoming."}</p></article>
        <article className="intel-record"><div className="intel-record-meta"><span>04</span><span>COMPLETED</span></div><h3>{fa ? "برگزار شد" : "Completed"}</h3><p>{fa ? "پس از پایان زمان رویداد، وضعیت آن به آرشیو منتقل می‌شود؛ لینک ضبط فقط با تأیید برگزارکننده نمایش داده می‌شود." : "After the event ends, its status moves to the archive; a recording link is shown only when confirmed by the organizer."}</p></article>
      </div>
      <p className="intel-disclaimer" style={{ marginTop: 16 }}>{fa
        ? "حریم خصوصی و ضبط: پیش از ضبط یا انتشار تصویر، صدا، اسلاید یا پرسش شرکت‌کنندگان باید رضایت و مجوز لازم اخذ شود. نشست عمومی با نشست دعوتی/خصوصی یکسان نیست. اطلاعات بیمار، داده قابل‌شناسایی، پرونده پزشکی یا داده محرمانه پژوهشی را در اتاق‌های عمومی یا سرویس‌های ثالث به اشتراک نگذارید."
        : "Privacy & recording: obtain the required consent and permissions before recording or publishing participant audio, video, slides or questions. Public sessions are not equivalent to invite-only/private meetings. Never share patient information, identifiable data, medical records or confidential research data in public rooms or third-party services."}</p>
      <p>{fa
        ? "نشانگرهای وضعیت بالا سیاست تحریریه PCELL هستند؛ آن‌ها تا زمانی که در صفحه رویداد به‌صورت جداگانه نمایش داده نشوند، به معنی وجود گردش‌کار خودکار در پایگاه داده نیستند."
        : "These labels describe PCELL's editorial policy; they do not imply an automated status workflow in the database unless explicitly shown on an individual event page."}</p>
    </section>

    <div className="intel-section-head">
      <div><p className="eyebrow">PCELL COMMUNITY · VERIFIED SUBMISSIONS</p><h2>{fa ? "رویدادهای تأییدشده جامعه PCELL" : "PCELL community events"}</h2></div>
    </div>
    {communityEvents.length ? <div className="trial-intel-grid">{communityEvents.map((event) => {
      const starts = new Date(event.start_at);
      const eventDateLabel = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle:"long", timeStyle:"short", timeZone:event.timezone || "UTC" }).format(starts);
      const online = event.event_format === "online";
      return <article className="intel-record" key={"community-" + event.id}>
        <div className="intel-record-meta"><span>{online ? (fa ? "نشست آنلاین" : "Online session") : event.event_format === "hybrid" ? (fa ? "حضوری و آنلاین" : "Hybrid event") : (fa ? "رویداد حضوری" : "In-person event")}</span><time>{eventDateLabel}</time></div>
        <h3><Link href={`/${lang}/events/${event.id}`}>{event.title}</Link></h3><p>{cleanImportedText(event.description).slice(0,520)}</p>
        <div className="feed-source">{event.organizer}{event.country ? " · " + event.country : ""}{event.modalities?.length ? " · " + event.modalities.join(" / ") : ""}</div>
        <p style={{marginTop:14,display:"flex",gap:14,flexWrap:"wrap"}}>
          <a href={event.event_url} target="_blank" rel="noopener noreferrer">{fa ? "اطلاعات رسمی" : "Official details"} ↗</a>
          {event.registration_url && <a href={event.registration_url} target="_blank" rel="noopener noreferrer">{fa ? "ثبت‌نام" : "Register"} ↗</a>}
          {event.meeting_url && <a href={event.meeting_url} target="_blank" rel="noopener noreferrer">{fa ? "بازکردن لینک جلسه" : "Open meeting link"} ↗</a>}
          {event.recording_url && <a href={event.recording_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده ضبط جلسه" : "Watch recording"} ↗</a>}
          <a href={"/api/events/" + event.id + "/calendar"}>{fa ? "افزودن به تقویم" : "Add to calendar"} ↓</a>
        </p>
        {event.meeting_url && <LiveSessionRoom meetingUrl={event.meeting_url} fa={fa} />}
        <EventCommunityActions eventId={event.id} fa={fa} />
      </article>;
    })}</div> : <div className="intel-empty">{!communityEventsAvailable ? (fa ? "داده رویدادهای جامعه به دلیل اختلال اتصال پایگاه داده در دسترس نیست." : "Community event records are unavailable because the database connection is down.") : (fa ? "هنوز رویدادی از مسیر جامعه PCELL تأیید و منتشر نشده است." : "No community-submitted events have been approved yet.")}</div>}

    <div className="intel-section-head">
      <div><p className="eyebrow">UPCOMING · CONFERENCES · WEBINARS</p><h2>{fa ? "رویدادهای پیش‌رو" : "Upcoming events"}</h2></div>
    </div>
    {upcoming.length ? <div className="trial-intel-grid">{upcoming.map((event) => card(event))}</div> :
      <div className="intel-empty">{!eventsAvailable ? (fa ? "داده رویدادها به دلیل اختلال اتصال پایگاه داده در دسترس نیست؛ این وضعیت به معنی نبود رویداد نیست." : "Event records are unavailable because the database connection is down; this does not mean no events exist.") : (fa
        ? "در حال حاضر رویداد آینده‌ای با تاریخ قابل‌تشخیص در رکوردهای منتشرشده پیدا نشد. این بخش با دریافت داده‌های معتبر از تقویم‌های رسمی تکمیل می‌شود."
        : "No upcoming event with a recognizable date is currently present in published records. This section will populate as verified records arrive from official calendars.")}</div>}

    <div className="intel-section-head" style={{ marginTop: 34 }}>
      <div><p className="eyebrow">PAST EVENTS · REPLAY</p><h2>{fa ? "آرشیو رویدادها و جلسات گذشته" : "Past events & session archive"}</h2></div>
    </div>
    {archive.length ? <div className="trial-intel-grid">{archive.slice(0, 30).map((event) => card(event, true))}</div> :
      <div className="intel-empty">{!eventsAvailable ? (fa ? "آرشیو رویدادها به دلیل اختلال اتصال پایگاه داده در دسترس نیست." : "The event archive is unavailable because the database connection is down.") : (fa ? "هنوز رویداد گذشته‌ای با تاریخ تأییدشده در آرشیو نیست." : "No past event with a verified event date is archived yet.")}</div>}

    <div className="intel-section-head" style={{ marginTop: 34 }}>
      <div><p className="eyebrow">DATE TO BE CONFIRMED</p><h2>{fa ? "رویدادهای شناسایی‌شده با تاریخ نامشخص" : "Discovered events awaiting date confirmation"}</h2></div>
    </div>
    {undated.length ? <div className="trial-intel-grid">{undated.slice(0, 30).map((event) => card(event, true))}</div> :
      <div className="intel-empty">{!eventsAvailable ? (fa ? "داده رویدادها به دلیل اختلال اتصال پایگاه داده در دسترس نیست." : "Event records are unavailable because the database connection is down.") : (fa ? "رویداد بدون تاریخ وجود ندارد." : "No undated event listings.")}</div>}

    <EventSubmissionForm fa={fa} />

    <p className="intel-disclaimer">{fa
      ? "رویدادها از منابع عمومی و لینک‌های برگزارکنندگان گردآوری می‌شوند. تاریخ انتشار خبر لزوماً تاریخ برگزاری رویداد نیست؛ تا زمانی که تاریخ برگزاری به‌صورت مستقل تأیید نشود، نباید آن را رویداد آینده تلقی کرد. پیشنهاد ثبت رویداد و همکاری علمی از مسیر تماس با PCELL قابل پیگیری است."
      : "Events are collected from public sources and organizer links. A publication date is not necessarily the event date; an item must not be treated as upcoming until its actual schedule is independently verified."}</p>
  </main>;
}
