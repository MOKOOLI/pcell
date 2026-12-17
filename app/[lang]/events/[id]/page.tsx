import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import "@/app/events.css";

export const dynamic = "force-dynamic";
type EventRecord = { id:number; title:string; description:string; organizer:string; start_at:string; end_at:string|null; timezone:string; event_format:string; venue:string|null; country:string|null; modalities:string[]; event_url:string; registration_url:string|null; meeting_url:string|null; recording_url:string|null };
type Session = { id:number; title:string; abstract:string|null; session_type:string; track_name:string|null; starts_at:string; ends_at:string; timezone:string; speaker_name:string|null; speaker_title:string|null; speaker_institution:string|null; moderator_name:string|null; room_name:string|null; meeting_url:string|null; recording_url:string|null; slides_url:string|null; status:string };
async function getEvent(id:number):Promise<EventRecord|null>{
 if(!process.env.DATABASE_URL)return null;
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT id,title,description,organizer,start_at,end_at,timezone,event_format,venue,country,modalities,event_url,registration_url,meeting_url,recording_url FROM pcell_events WHERE id=${id} AND status='published' LIMIT 1`;return rows[0] as unknown as EventRecord||null;}catch(error){console.error("[PCELL] Public event detail unavailable",error instanceof Error?error.name:"UnknownError");return null;}
}
async function getSessions(id:number):Promise<Session[]>{
 try{const sql=neon(process.env.DATABASE_URL!);const rows=await sql`SELECT id,title,abstract,session_type,track_name,starts_at,ends_at,timezone,speaker_name,speaker_title,speaker_institution,moderator_name,room_name,meeting_url,recording_url,slides_url,status FROM pcell_event_sessions WHERE event_id=${id} AND status IN ('published','live','completed') ORDER BY starts_at,display_order,id`;return rows as unknown as Session[];}catch{return [];}
}
export async function generateMetadata({params}:{params:Promise<{lang:string;id:string}>}):Promise<Metadata>{
 const {lang,id}=await params;if(!langs.includes(lang as Lang)||!/^\d+$/.test(id))return {robots:{index:false,follow:false}};
 const event=await getEvent(Number(id));if(!event)return {title:"PCELL event",robots:{index:false,follow:false}};
 const description=event.description.slice(0,160);
 return {title:`${event.title} | PCELL Events`,description,openGraph:{title:event.title,description,type:"article"},twitter:{card:"summary",title:event.title,description}};
}
export default async function EventDetail({params}:{params:Promise<{lang:string;id:string}>}){
 const {lang,id}=await params;if(!langs.includes(lang as Lang)||!/^\d+$/.test(id))notFound();const fa=lang==="fa";const event=await getEvent(Number(id));if(!event)notFound();const sessions=await getSessions(event.id);
 const date=(v:string)=>new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"full",timeStyle:"short",timeZone:event.timezone||"UTC"}).format(new Date(v));
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/events`}>← {fa?"بازگشت به رویدادها":"Back to events"}</Link><p className="eyebrow">PCELL / VERIFIED COMMUNITY EVENT</p><h1>{event.title}</h1><p className="intel-sub">{event.organizer}{event.country?" · "+event.country:""}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/events/${id}`}>{fa?"English":"فارسی"}</Link></header>
  <article className="intel-record"><div className="intel-record-meta"><span>{event.event_format==="online"?(fa?"آنلاین":"Online"):event.event_format==="hybrid"?(fa?"ترکیبی":"Hybrid"):(fa?"حضوری":"In person")}</span><time>{date(event.start_at)}</time></div><p>{event.description}</p>{event.end_at&&<p><strong>{fa?"پایان: ":"Ends: "}</strong>{date(event.end_at)}</p>}{event.venue&&<p>{event.venue}</p>}{event.modalities?.length>0&&<div className="pipeline-meta">{event.modalities.map(x=><span key={x}>{x}</span>)}</div>}<div className="event-profile-links"><a href={event.event_url} target="_blank" rel="noopener noreferrer">{fa?"اطلاعات رسمی":"Official event page"} ↗</a>{event.registration_url&&<a href={event.registration_url} target="_blank" rel="noopener noreferrer">{fa?"ثبت‌نام":"Register"} ↗</a>}{event.meeting_url&&<a href={event.meeting_url} target="_blank" rel="noopener noreferrer">{fa?"ورود به جلسه":"Join session"} ↗</a>}{event.recording_url&&<a href={event.recording_url} target="_blank" rel="noopener noreferrer">{fa?"ضبط جلسه":"Recording"} ↗</a>}</div><p><a href={`/api/events/${event.id}/calendar`}>{fa?"افزودن به تقویم":"Add to calendar"} ↓</a></p></article>
  {sessions.length>0&&<section><div className="intel-section-head"><div><p className="eyebrow">SCIENTIFIC PROGRAMME</p><h2>{fa?"برنامه نشست‌ها":"Conference agenda"}</h2></div></div><div className="trial-intel-grid">{sessions.map(s=><article className="intel-record" key={s.id}><div className="intel-record-meta"><span>{s.track_name||s.session_type}</span><time>{date(s.starts_at)}</time></div><h3>{s.title}</h3>{s.abstract&&<p>{s.abstract}</p>}{s.speaker_name&&<p><strong>{s.speaker_name}</strong>{s.speaker_title?" · "+s.speaker_title:""}{s.speaker_institution?" · "+s.speaker_institution:""}</p>}{s.moderator_name&&<p>{fa?"مدیر نشست: ":"Moderator: "}{s.moderator_name}</p>}<div className="event-profile-links">{s.meeting_url&&<a href={s.meeting_url} target="_blank" rel="noopener noreferrer">{fa?"ورود":"Join"} ↗</a>}{s.recording_url&&<a href={s.recording_url} target="_blank" rel="noopener noreferrer">{fa?"ضبط":"Recording"} ↗</a>}{s.slides_url&&<a href={s.slides_url} target="_blank" rel="noopener noreferrer">{fa?"اسلایدها":"Slides"} ↗</a>}</div></article>)}</div></section>}
 </main>;
}
