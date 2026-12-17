"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Lang = "fa" | "en";
type EventRow = {
  id:number; title:string; description:string; organizer:string; organizer_email:string|null;
  start_at:string; end_at:string|null; timezone:string; event_format:string; venue:string|null;
  country:string|null; modalities:string[]; event_url:string; registration_url:string|null;
  meeting_url:string|null; recording_url:string|null; status:string;
  submitted_by_email:string|null; created_at:string;
};

export default function EditorialEvents({lang}:{lang:Lang}) {
  const fa=lang==="fa";
  const t=(en:string,faText:string)=>fa?faText:en;
  const [events,setEvents]=useState<EventRow[]>([]);
  const [busy,setBusy]=useState<number|null>(null);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  async function load(){
    try{
      const r=await fetch("/api/editorial/events",{cache:"no-store"});
      const j=await r.json();
      if(!r.ok)throw new Error(j.error||t("Could not load events","بارگذاری رویدادها ممکن نشد"));
      setEvents(j.events||[]);setFailed(false);
    }catch(e){setFailed(true);setMessage(e instanceof Error?e.message:t("Unable to load event queue.","بارگذاری صف رویدادها انجام نشد."));}
  }
  useEffect(()=>{void load();},[]);
  async function review(id:number,status:"published"|"rejected"|"cancelled"){
    setBusy(id);setMessage("");
    try{
      const r=await fetch("/api/editorial/events",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const j=await r.json();if(!r.ok)throw new Error(j.error||t("Review failed.","بررسی انجام نشد"));
      await load();setMessage(t("Event status updated.","وضعیت رویداد به‌روزرسانی شد."));
    }catch(e){setMessage(e instanceof Error?e.message:t("Review failed.","بررسی انجام نشد"));}
    finally{setBusy(null);}
  }
  const pending=events.filter(e=>e.status==="pending_review");
  const format=(value:string)=>value.replaceAll("_"," ").replace("online",t("online","آنلاین")).replace("hybrid",t("hybrid","ترکیبی")).replace("in_person",t("in person","حضوری"));
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header"><div><p className="eyebrow">PCELL EDITORIAL STUDIO</p><h1>{t("Events moderation","مدیریت و بررسی رویدادها")}</h1><p className="intel-sub">{t("Review community-submitted events before they appear in the public calendar.","رویدادهای پیشنهادی را پیش از انتشار در تقویم عمومی بررسی کنید.")}</p></div><button className="event-refresh" onClick={()=>void load()}>{t("Refresh","به‌روزرسانی")} ↻</button></header>
    <section className="intel-stats"><div><span>{t("Awaiting review","در انتظار بررسی")}</span><strong>{pending.length}</strong></div><div><span>{t("Published","منتشرشده")}</span><strong>{events.filter(e=>e.status==="published").length}</strong></div><div><span>{t("Rejected","ردشده")}</span><strong>{events.filter(e=>e.status==="rejected").length}</strong></div><div><span>{t("Total loaded","کل موارد")}</span><strong>{events.length}</strong></div></section>
    {message&&<p role="status" className={failed?"event-form-error":"event-form-success"}>{message}</p>}
    {pending.length===0&&!failed&&<div className="intel-empty">{t("No event submissions are waiting for review.","هیچ رویدادی در انتظار بررسی نیست.")}</div>}
    <div className="trial-intel-grid">{pending.map(e=><article className="intel-record" key={e.id}>
      <div className="intel-record-meta"><span>{format(e.event_format)}</span><time>{new Date(e.start_at).toLocaleString(fa?"fa-IR":"en-US")}</time></div>
      <h2>{e.title}</h2><p>{e.description}</p><p><Link href={`/${lang}/editorial/events/${e.id}/agenda`}>{t("Edit scientific agenda","ویرایش برنامه علمی")} →</Link></p><p><strong>{e.organizer}</strong>{e.country?" · "+e.country:""}{e.venue?" · "+e.venue:""}</p>
      <p className="feed-source">{(e.modalities||[]).join(" · ")}{e.organizer_email?" · "+e.organizer_email:""}</p>
      <p><a href={e.event_url} target="_blank" rel="noopener noreferrer">{t("Official event page","صفحه رسمی رویداد")} ↗</a>{e.registration_url&&<> · <a href={e.registration_url} target="_blank" rel="noopener noreferrer">{t("Registration","ثبت‌نام")} ↗</a></>}{e.meeting_url&&<> · <a href={e.meeting_url} target="_blank" rel="noopener noreferrer">{t("Meeting link (private review)","پیوند نشست (فقط بررسی داخلی)")} ↗</a></>}</p>
      <div className="event-review-actions"><button disabled={busy===e.id} onClick={()=>void review(e.id,"published")}>{t("Approve & publish","تأیید و انتشار")}</button><button disabled={busy===e.id} className="event-reject" onClick={()=>void review(e.id,"rejected")}>{t("Reject","رد کردن")}</button></div>
    </article>)}</div>
  </main>;
}
