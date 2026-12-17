import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import EventCommunityActions from "@/components/EventCommunityActions";
import LiveSessionRoom from "@/components/LiveSessionRoom";
import { isCgtRelevantEvent } from "@/lib/cgt-relevance.mjs";
import "@/app/events.css";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type EventDetail = {
  id:number; title:string; description:string; organizer:string; start_at:string; end_at:string|null;
  timezone:string; event_format:string; venue:string|null; country:string|null; modalities:string[];
  event_url:string; registration_url:string|null; meeting_url:string|null; recording_url:string|null;
  capacity:number|null; registration_deadline:string|null; registration_open:boolean;
};
type Speaker = { display_name:string; headline:string|null; institution:string|null; public_slug:string|null; speaker_role:string|null; talk_title:string|null };
type Resource = { id:number; title:string; description:string|null; resource_type:string; resource_url:string };
type ConferenceSession = { id:number; title:string; abstract:string|null; session_type:string; track_name:string|null; starts_at:string; ends_at:string; timezone:string; speaker_name:string|null; speaker_title:string|null; speaker_institution:string|null; moderator_name:string|null; room_name:string|null; meeting_url:string|null; recording_url:string|null; slides_url:string|null; status:string };

async function getDetail(id:number) {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT id,title,description,organizer,start_at,end_at,timezone,event_format,venue,country,
        modalities,event_url,registration_url,meeting_url,recording_url,capacity,registration_deadline,registration_open
      FROM pcell_events WHERE id=${id} AND status='published' LIMIT 1
    `;
    if (!rows.length || !isCgtRelevantEvent(rows[0] as unknown as EventDetail)) return null;
    const [speakers,resources] = await Promise.all([
      sql`
        SELECT p.display_name,p.headline,p.institution,p.public_slug,s.speaker_role,s.talk_title
        FROM pcell_event_speakers s
        JOIN pcell_scientist_profiles p ON p.id=s.profile_id
        WHERE s.event_id=${id} AND p.visibility='public' AND p.verification_status='verified'
        ORDER BY s.display_order,p.display_name
      `,
      sql`
        SELECT id,title,description,resource_type,resource_url
        FROM pcell_event_resources
        WHERE event_id=${id} AND status='published'
        ORDER BY created_at DESC
      `
    ]);
    let sessions: ConferenceSession[] = [];
    try {
      sessions = await sql`
        SELECT id,title,abstract,session_type,track_name,starts_at,ends_at,timezone,speaker_name,speaker_title,speaker_institution,moderator_name,room_name,meeting_url,recording_url,slides_url,status
        FROM pcell_event_sessions WHERE event_id=${id} AND status IN ('published','live','completed')
        ORDER BY starts_at ASC,display_order ASC,id ASC
      ` as unknown as ConferenceSession[];
    } catch {
      // Keep existing event pages available until the agenda migration is applied.
    }
    return {
      event: rows[0] as unknown as EventDetail,
      speakers: speakers as unknown as Speaker[],
      resources: resources as unknown as Resource[],
      sessions,
    };
  } catch (error) {
    console.error("[PCELL] Event detail unavailable", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
}

export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
  const {lang}=await params;
  if (!langs.includes(lang as Lang)) return {};
  return { title: lang==="fa" ? "جزئیات رویداد علمی | PCELL" : "Scientific Event Details | PCELL", robots:{index:false,follow:true} };
}

export default async function EventDetailPage({params}:{params:Promise<{lang:string;id:string}>}) {
  const {lang,id:rawId}=await params;
  if (!langs.includes(lang as Lang)) notFound();
  const id=Number(rawId);
  if (!Number.isSafeInteger(id) || id<=0) notFound();
  const data=await getDetail(id);
  if (!data) notFound();
  const {event,speakers,resources,sessions}=data;
  const fa=lang==="fa";
  const fmt=(value:string)=>new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"full",timeStyle:"short",timeZone:event.timezone||"UTC"}).format(new Date(value));
  const formatLabel=event.event_format==="online"?(fa?"آنلاین":"Online"):event.event_format==="hybrid"?(fa?"ترکیبی":"Hybrid"):(fa?"حضوری":"In person");
  const registrationAvailable=event.registration_open && (!event.registration_deadline || new Date(event.registration_deadline).getTime()>=Date.now());
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}/events`}>← {fa?"بازگشت به رویدادها":"Back to events"}</Link>
        <p className="eyebrow">PCELL / COMMUNITY EVENT</p><h1>{event.title}</h1>
        <p className="intel-sub">{event.description}</p>
      </div>
      <Link className="intel-lang" href={`/${fa?"en":"fa"}/events/${id}`}>{fa?"English":"فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa?"زمان شروع":"Starts"}</span><strong>{fmt(event.start_at)}</strong></div>
      <div><span>{fa?"زمان پایان":"Ends"}</span><strong>{event.end_at?fmt(event.end_at):(fa?"اعلام نشده":"Not specified")}</strong></div>
      <div><span>{fa?"شیوه برگزاری":"Format"}</span><strong>{formatLabel}</strong></div>
      <div><span>{fa?"برگزارکننده":"Organizer"}</span><strong>{event.organizer}</strong></div>
    </section>
    <section className="intel-record" style={{marginTop:20}}>
      <h2>{fa?"اطلاعات و دسترسی":"Event information & access"}</h2>
      <p>{[event.venue,event.country,event.timezone].filter(Boolean).join(" · ")}</p>
      {event.modalities?.length>0&&<div className="pipeline-meta">{event.modalities.map(x=><span key={x}>{x}</span>)}</div>}
      <p className="event-profile-links">
        <a href={event.event_url} target="_blank" rel="noopener noreferrer">{fa?"صفحه رسمی برگزارکننده":"Official organizer page"} ↗</a>
        {event.registration_url&&registrationAvailable&&<a href={event.registration_url} target="_blank" rel="noopener noreferrer">{fa?"ثبت‌نام":"Register"} ↗</a>}
        {event.meeting_url&&<a href={event.meeting_url} target="_blank" rel="noopener noreferrer">{fa?"ورود به نشست":"Join session"} ↗</a>}
        {event.recording_url&&<a href={event.recording_url} target="_blank" rel="noopener noreferrer">{fa?"مشاهده ضبط جلسه":"Watch recording"} ↗</a>}
        <a href={`/api/events/${id}/calendar`}>{fa?"افزودن به تقویم":"Add to calendar"} ↓</a>
      </p>
      {!registrationAvailable&&event.registration_url&&<p className="intel-disclaimer">{fa?"ثبت‌نام طبق اطلاعات ثبت‌شده برگزارکننده باز نیست یا مهلت آن گذشته است.":"Registration is marked closed or its deadline has passed."}</p>}
      {event.capacity&&<p>{fa?"ظرفیت اعلام‌شده":"Published capacity"}: {event.capacity}</p>}
      {event.registration_deadline&&<p>{fa?"مهلت ثبت‌نام":"Registration deadline"}: {fmt(event.registration_deadline)}</p>}
      {event.meeting_url&&<LiveSessionRoom meetingUrl={event.meeting_url} fa={fa}/>}
      <EventCommunityActions eventId={event.id} fa={fa}/>
    </section>
    <section className="intel-record" style={{marginTop:20}}>
      <p className="eyebrow">SCIENTIFIC PROGRAMME</p><h2>{fa?"سخنرانان و برنامه علمی":"Speakers & scientific programme"}</h2>
      {speakers.length?<div className="trial-intel-grid">{speakers.map((speaker,i)=><article className="intel-record" key={i}>
        <h3>{speaker.public_slug?<Link href={`/${lang}/scientists/${encodeURIComponent(speaker.public_slug)}`}>{speaker.display_name}</Link>:speaker.display_name}</h3>
        {speaker.headline&&<p>{speaker.headline}</p>}{speaker.institution&&<p className="feed-source">{speaker.institution}</p>}
        {speaker.speaker_role&&<p>{fa?"نقش":"Role"}: {speaker.speaker_role}</p>}{speaker.talk_title&&<p>{fa?"عنوان ارائه":"Talk"}: {speaker.talk_title}</p>}
      </article>)}</div>:<p className="intel-empty">{fa?"هنوز سخنران تأییدشده‌ای برای این رویداد ثبت نشده است.":"No verified speakers have been listed for this event yet."}</p>}
    </section>
    <section className="intel-record" style={{marginTop:20}}>
      <p className="eyebrow">CONFERENCE AGENDA</p><h2>{fa?"برنامه نشست‌ها و اتاق‌های علمی":"Conference sessions & live rooms"}</h2>
      {sessions.length?<div className="conference-agenda"><div className="conference-session-list">{sessions.map(session=><article className="conference-session" key={session.id}>
        <div className="conference-session-meta"><span>{session.session_type}{session.track_name?` · ${session.track_name}`:""}</span><span className="conference-session-time">{new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"short",timeStyle:"short",timeZone:session.timezone||event.timezone||"UTC"}).format(new Date(session.starts_at))} – {new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"short",timeStyle:"short",timeZone:session.timezone||event.timezone||"UTC"}).format(new Date(session.ends_at))}</span></div>
        <h3>{session.title}</h3>{session.abstract&&<p>{session.abstract}</p>}
        {(session.speaker_name||session.speaker_institution)&&<p>{[session.speaker_name,session.speaker_title,session.speaker_institution].filter(Boolean).join(" · ")}</p>}
        {session.moderator_name&&<p>{fa?"مدیر نشست":"Moderator"}: {session.moderator_name}</p>}
        <div className="conference-session-links">{session.meeting_url&&<a href={session.meeting_url} target="_blank" rel="noopener noreferrer">{fa?"ورود به اتاق نشست":"Join session room"} ↗</a>}{session.recording_url&&<a href={session.recording_url} target="_blank" rel="noopener noreferrer">{fa?"ضبط نشست":"Recording"} ↗</a>}{session.slides_url&&<a href={session.slides_url} target="_blank" rel="noopener noreferrer">{fa?"اسلایدها":"Slides"} ↗</a>}</div>
      </article>)}</div></div>:<p className="intel-empty">{fa?"برنامه نشست‌ها هنوز توسط برگزارکننده منتشر نشده است.":"The organizer has not published the session agenda yet."}</p>}
    </section>
    <section className="intel-record" style={{marginTop:20}}>
      <p className="eyebrow">POST-EVENT RESOURCES</p><h2>{fa?"منابع و خروجی‌های علمی":"Scientific resources & outputs"}</h2>
      {resources.length?<ul>{resources.map(resource=><li key={resource.id}><a href={resource.resource_url} target="_blank" rel="noopener noreferrer">{resource.title} ↗</a> <span className="feed-source">· {resource.resource_type}</span>{resource.description&&<p>{resource.description}</p>}</li>)}</ul>:<p className="intel-empty">{fa?"هنوز فایل ارائه، مقاله، داده یا ضبط تأییدشده‌ای منتشر نشده است.":"No approved slides, papers, datasets or recordings have been published yet."}</p>}
    </section>
    <p className="intel-disclaimer">{fa?"اطلاعات این صفحه از داده‌های تأیید و منتشرشده جامعه PCELL نمایش داده می‌شود. جزئیات ثبت‌نام و زمان‌بندی را پیش از اقدام در وب‌سایت برگزارکننده بررسی کنید.":"This page displays approved and published PCELL community data. Verify schedules and registration details with the organizer before making arrangements."}</p>
  </main>;
}
