import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import EventSubmissionForm from "@/components/EventSubmissionForm";
import EventCommunityActions from "@/components/EventCommunityActions";
import "@/app/events.css";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type CommunityEvent = { id:number; title:string; description:string; organizer:string; start_at:string; end_at:string|null; timezone:string; event_format:string; venue:string|null; country:string|null; modalities:string[]; event_url:string; registration_url:string|null; meeting_url:string|null; recording_url:string|null; };

type ConferenceSession = {
  id:number; event_id:number; title:string; abstract:string|null; session_type:string;
  track_name:string|null; starts_at:string; ends_at:string; timezone:string;
  speaker_name:string|null; speaker_title:string|null; speaker_institution:string|null;
  moderator_name:string|null; room_name:string|null; meeting_url:string|null;
  recording_url:string|null; slides_url:string|null; status:string;
};

type EventRecord = {
  id: number;
  title_en: string;
  summary_en: string | null;
  original_url: string;
  source_name: string | null;
  published_at: string | null;
  tags: string[];
};

async function getEvents(): Promise<EventRecord[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title_en,summary_en,original_url,source_name,published_at,tags
      FROM news_items
      WHERE status='published'
        AND (
          tags && ARRAY['event-type:event','event-type:conference','event-type:webinar','event-type:workshop','event-type:symposium','event-type:meeting']::text[]
          OR EXISTS (
            SELECT 1 FROM unnest(COALESCE(tags, ARRAY[]::text[])) tag
            WHERE tag ILIKE 'event-class:%' OR tag ILIKE 'event-format:%'
          )
        )
      ORDER BY published_at DESC NULLS LAST
      LIMIT 100
    `;
    return rows as unknown as EventRecord[];
  } catch {
    return [];
  }
}

async function getCommunityEvents(): Promise<CommunityEvent[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title,description,organizer,start_at,end_at,timezone,event_format,venue,country,
        modalities,event_url,registration_url,meeting_url,recording_url
      FROM pcell_events WHERE status='published'
      ORDER BY start_at ASC LIMIT 100
    `;
    return rows as unknown as CommunityEvent[];
  } catch (error) {
    console.error("[PCELL] Community events unavailable", error instanceof Error ? error.name : "UnknownError");
    return [];
  }
}

async function getConferenceSessions(eventIds:number[]):Promise<ConferenceSession[]> {
  if (!process.env.DATABASE_URL || eventIds.length===0) return [];
  try {
    const sql=neon(process.env.DATABASE_URL);
    const rows=await sql`
      SELECT id,event_id,title,abstract,session_type,track_name,starts_at,ends_at,timezone,
        speaker_name,speaker_title,speaker_institution,moderator_name,room_name,meeting_url,
        recording_url,slides_url,status
      FROM pcell_event_sessions
      WHERE event_id = ANY(${eventIds}::bigint[])
        AND status IN ('published','live','completed')
      ORDER BY starts_at ASC,display_order ASC,id ASC
    `;
    return rows as unknown as ConferenceSession[];
  } catch(error) {
    console.error("[PCELL] Conference agenda unavailable",error instanceof Error?error.name:"UnknownError");
    return [];
  }
}

export default async function Events({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const [events, communityEvents] = await Promise.all([getEvents(), getCommunityEvents()]);
  const conferenceSessions=await getConferenceSessions(communityEvents.map((event)=>event.id));
  const sessionsByEvent=new Map<number,ConferenceSession[]>();
  for (const session of conferenceSessions) {
    const list=sessionsByEvent.get(session.event_id)||[];
    list.push(session);
    sessionsByEvent.set(session.event_id,list);
  }
  const now = new Date().toISOString().slice(0, 10);
  const eventDate = (event: EventRecord) => (event.tags || []).find((tag) => tag.startsWith("event-date:"))?.slice("event-date:".length) || null;
  const upcoming = events.filter((event) => eventDate(event) && eventDate(event)! >= now);
  const archive = events.filter((event) => eventDate(event) && eventDate(event)! < now);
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

    <section className="intel-stats">
      <div><span>{fa ? "رویدادهای آینده در داده‌های فعلی" : "Upcoming indexed events"}</span><strong>{upcoming.length + communityEvents.filter((event) => new Date(event.start_at).getTime() >= Date.now()).length}</strong></div>
      <div><span>{fa ? "آرشیو رویدادها" : "Event archive"}</span><strong>{archive.length + communityEvents.filter((event) => new Date(event.start_at).getTime() < Date.now()).length}</strong></div>
      <div><span>{fa ? "جلسات آنلاین شناسایی‌شده" : "Online sessions identified"}</span><strong>{events.filter((event) => isOnline(event.tags)).length + communityEvents.filter((event) => event.event_format === "online" || event.event_format === "hybrid").length}</strong></div>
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
        ? "این فضا برای وبینارهای تخصصی، ارائه پژوهشگران، میزگردهای صنعتی و جلسات پرسش‌وپاسخ طراحی شده است. در نسخه فعلی، ثبت‌نام و ورود از طریق لینک برگزارکننده انجام می‌شود؛ اتصال مستقیم به سرویس ویدئو و میزبانی داخلی در مرحله بعد توسعه می‌یابد."
        : "A dedicated space for scientific webinars, researcher presentations, industry roundtables and Q&A. In this release, registration and attendance use the organizer’s meeting link; native video hosting and in-platform registration are planned for a later phase."}</p>
      <div className="pipeline-meta">
        <span>Zoom</span><span>Google Meet</span><span>Microsoft Teams</span><span>Live stream & recordings</span>
      </div>
      <p className="intel-disclaimer">{fa
        ? "PCELL در این مرحله میزبان تماس تصویری نیست و لینک جلسه را از برگزارکننده اصلی نمایش می‌دهد. پیش از ورود، دامنه و اعتبار لینک را بررسی کنید."
        : "PCELL does not host video calls in this release; it links to the organizer’s official meeting page. Verify the destination before joining."}</p>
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
        <h3><Link href={`/${lang}/events/${event.id}`}>{event.title}</Link></h3><p>{event.description.slice(0,520)}</p>
        <div className="feed-source">{event.organizer}{event.country ? " · " + event.country : ""}{event.modalities?.length ? " · " + event.modalities.join(" / ") : ""}</div>
        <p style={{marginTop:14,display:"flex",gap:14,flexWrap:"wrap"}}>
          <Link href={`/${lang}/events/${event.id}`}>{fa ? "صفحه اختصاصی رویداد" : "Event detail page"} →</Link>\n          <a href={event.event_url} target="_blank" rel="noopener noreferrer">{fa ? "اطلاعات رسمی" : "Official details"} ↗</a>
          {event.registration_url && <a href={event.registration_url} target="_blank" rel="noopener noreferrer">{fa ? "ثبت‌نام" : "Register"} ↗</a>}
          {event.meeting_url && <a href={event.meeting_url} target="_blank" rel="noopener noreferrer">{fa ? "ورود به جلسه زنده" : "Join live session"} ↗</a>}
          {event.recording_url && <a href={event.recording_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده ضبط جلسه" : "Watch recording"} ↗</a>}
          <a href={"/api/events/" + event.id + "/calendar"}>{fa ? "افزودن به تقویم" : "Add to calendar"} ↓</a>
        </p>
        {sessionsByEvent.has(event.id) && <section className="conference-agenda">
          <div className="conference-agenda-heading">
            <strong>{fa?"برنامه علمی و اتاق‌های نشست":"Scientific agenda & session rooms"}</strong>
            <span>{sessionsByEvent.get(event.id)!.length} {fa?"نشست":"sessions"}</span>
          </div>
          <div className="conference-session-list">
            {sessionsByEvent.get(event.id)!.map((session)=>{
              const sessionDate=(value:string)=>new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short",timeZone:session.timezone||event.timezone||"UTC"}).format(new Date(value));
              const kind:Record<string,string>={keynote:fa?"سخنرانی کلیدی":"Keynote",talk:fa?"ارائه علمی":"Scientific talk",panel:fa?"میزگرد":"Panel",workshop:fa?"کارگاه":"Workshop",qa:fa?"پرسش‌وپاسخ":"Q&A",networking:fa?"شبکه‌سازی":"Networking",break:fa?"استراحت":"Break"};
              const state:Record<string,string>={published:fa?"برنامه‌ریزی‌شده":"Scheduled",live:fa?"در حال برگزاری":"Live now",completed:fa?"پایان‌یافته":"Completed",cancelled:fa?"لغوشده":"Cancelled"};
              return <article className="conference-session" key={session.id}>
                <div className="conference-session-meta"><span>{kind[session.session_type]||session.session_type}</span><span>{state[session.status]||session.status}</span></div>
                <h4>{session.title}</h4>
                <p className="conference-session-time">{sessionDate(session.starts_at)} – {sessionDate(session.ends_at)} · {session.timezone}</p>
                {session.track_name&&<p className="feed-source">{fa?"مسیر":"Track"}: {session.track_name}{session.room_name?" · "+(fa?"اتاق":"Room")+": "+session.room_name:""}</p>}
                {session.abstract&&<p>{session.abstract.slice(0,700)}</p>}
                {(session.speaker_name||session.moderator_name)&&<p className="feed-source">{session.speaker_name?((fa?"سخنران: ":"Speaker: ")+session.speaker_name):""}{session.speaker_title?" · "+session.speaker_title:""}{session.speaker_institution?" · "+session.speaker_institution:""}{session.moderator_name?" · "+(fa?"مدیر نشست: ":"Moderator: ")+session.moderator_name:""}</p>}
                <div className="conference-session-links">
                  {session.meeting_url&&<a href={session.meeting_url} target="_blank" rel="noopener noreferrer">{fa?"ورود به اتاق نشست":"Join session room"} ↗</a>}
                  {session.recording_url&&<a href={session.recording_url} target="_blank" rel="noopener noreferrer">{fa?"مشاهده ضبط":"Watch recording"} ↗</a>}
                  {session.slides_url&&<a href={session.slides_url} target="_blank" rel="noopener noreferrer">{fa?"دریافت اسلایدها":"Slides"} ↗</a>}
                </div>
              </article>;
            })}
          </div>
        </section>}
        <EventCommunityActions eventId={event.id} fa={fa} />
      </article>;
    })}</div> : <div className="intel-empty">{fa ? "هنوز رویدادی از مسیر جامعه PCELL تأیید و منتشر نشده است." : "No community-submitted events have been approved yet."}</div>}

    <div className="intel-section-head">
      <div><p className="eyebrow">UPCOMING · CONFERENCES · WEBINARS</p><h2>{fa ? "رویدادهای پیش‌رو" : "Upcoming events"}</h2></div>
    </div>
    {upcoming.length ? <div className="trial-intel-grid">{upcoming.map((event) => card(event))}</div> :
      <div className="intel-empty">{fa
        ? "در حال حاضر رویداد آینده‌ای با تاریخ قابل‌تشخیص در رکوردهای منتشرشده پیدا نشد. این بخش با دریافت داده‌های معتبر از تقویم‌های رسمی تکمیل می‌شود."
        : "No upcoming event with a recognizable date is currently present in published records. This section will populate as verified records arrive from official calendars."}</div>}

    <div className="intel-section-head" style={{ marginTop: 34 }}>
      <div><p className="eyebrow">PAST EVENTS · REPLAY</p><h2>{fa ? "آرشیو رویدادها و جلسات گذشته" : "Past events & session archive"}</h2></div>
    </div>
    {archive.length ? <div className="trial-intel-grid">{archive.slice(0, 30).map((event) => card(event, true))}</div> :
      <div className="intel-empty">{fa ? "هنوز رویداد گذشته‌ای با تاریخ تأییدشده در آرشیو نیست." : "No past event with a verified event date is archived yet."}</div>}

    <div className="intel-section-head" style={{ marginTop: 34 }}>
      <div><p className="eyebrow">DATE TO BE CONFIRMED</p><h2>{fa ? "رویدادهای شناسایی‌شده با تاریخ نامشخص" : "Discovered events awaiting date confirmation"}</h2></div>
    </div>
    {undated.length ? <div className="trial-intel-grid">{undated.slice(0, 30).map((event) => card(event, true))}</div> :
      <div className="intel-empty">{fa ? "رویداد بدون تاریخ وجود ندارد." : "No undated event listings."}</div>}

    <EventSubmissionForm fa={fa} />

    <p className="intel-disclaimer">{fa
      ? "رویدادها از منابع عمومی و لینک‌های برگزارکنندگان گردآوری می‌شوند. تاریخ انتشار خبر لزوماً تاریخ برگزاری رویداد نیست؛ تا زمانی که تاریخ برگزاری به‌صورت مستقل تأیید نشود، نباید آن را رویداد آینده تلقی کرد. پیشنهاد ثبت رویداد و همکاری علمی از مسیر تماس با PCELL قابل پیگیری است."
      : "Events are collected from public sources and organizer links. A publication date is not necessarily the event date; an item must not be treated as upcoming until its actual schedule is independently verified."}</p>
  </main>;
}
