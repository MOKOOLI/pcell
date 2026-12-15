"use client";

import { useCallback, useEffect, useState } from "react";

type Session = {
  id:number; title:string; session_type:string; starts_at:string; ends_at:string;
  timezone:string; speaker_name:string|null; track_name:string|null; status:string;
};
const types = ["keynote","talk","panel","workshop","qa","networking","break"];
const initial = {
  title:"", session_type:"talk", starts_at:"", ends_at:"", timezone:"UTC",
  track_name:"", abstract:"", speaker_name:"", speaker_title:"", speaker_institution:"",
  moderator_name:"", room_name:"", meeting_url:"", recording_url:"", slides_url:""
};
export default function AgendaManager({eventId,fa}:{eventId:number;fa:boolean}) {
  const [sessions,setSessions]=useState<Session[]>([]);
  const [form,setForm]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const endpoint=`/api/editorial/event-sessions?event_id=${eventId}`;
  const load=useCallback(async()=>{
    setBusy(true);setMessage("");
    try { const r=await fetch(endpoint,{cache:"no-store"});const data=await r.json();if(!r.ok)throw new Error(data.error||"Load failed");setSessions(data.sessions||[]); }
    catch(e){setMessage(e instanceof Error?e.message:"Unable to load sessions.");}
    finally{setBusy(false);}
  },[endpoint]);
  useEffect(()=>{void load();},[load]);
  const update=(key:keyof typeof initial,value:string)=>setForm(current=>({...current,[key]:value}));
  async function create(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage("");
    try{const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,starts_at:new Date(form.starts_at).toISOString(),ends_at:new Date(form.ends_at).toISOString()})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Create failed");setForm(initial);setMessage(fa?"جلسه به‌صورت پیش‌نویس ذخیره شد.":"Session saved as draft.");await load();}
    catch(e){setMessage(e instanceof Error?e.message:"Unable to save session.");}
    finally{setBusy(false);}
  }
  async function status(id:number,status:string){
    setBusy(true);try{const r=await fetch(endpoint,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Update failed");await load();}
    catch(e){setMessage(e instanceof Error?e.message:"Unable to update status.");}finally{setBusy(false);}
  }
  async function remove(id:number){
    if(!window.confirm(fa?"این جلسه حذف شود؟":"Delete this session?"))return;
    setBusy(true);try{const r=await fetch(endpoint,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Delete failed");await load();}
    catch(e){setMessage(e instanceof Error?e.message:"Unable to delete session.");}finally{setBusy(false);}
  }
  const label=(en:string,faText:string)=>fa?faText:en;
  return <section className="agenda-manager" dir={fa?"rtl":"ltr"}>
    <div className="agenda-manager-head"><div><p className="eyebrow">PCELL · EDITORIAL CONTROL</p><h2>{label("Conference agenda manager","مدیریت برنامه کنفرانس")}</h2><p>{label("Only authenticated editorial administrators can create, publish or remove sessions.","فقط مدیران تحریریه پس از احراز هویت می‌توانند نشست ایجاد، منتشر یا حذف کنند.")}</p></div><button type="button" onClick={()=>void load()} disabled={busy}>{label("Refresh","به‌روزرسانی")}</button></div>
    <form className="agenda-form" onSubmit={create}>
      <h3>{label("Add a session","افزودن نشست جدید")}</h3>
      <label>{label("Session title *","عنوان نشست *")}<input required minLength={3} maxLength={240} value={form.title} onChange={e=>update("title",e.target.value)}/></label>
      <div className="agenda-form-grid">
        <label>{label("Type","نوع نشست")}<select value={form.session_type} onChange={e=>update("session_type",e.target.value)}>{types.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
        <label>{label("Timezone (IANA)","منطقه زمانی (IANA)")}<input required value={form.timezone} onChange={e=>update("timezone",e.target.value)} placeholder="Europe/Berlin"/></label>
        <label>{label("Starts at *","شروع *")}<input required type="datetime-local" value={form.starts_at} onChange={e=>update("starts_at",e.target.value)}/></label>
        <label>{label("Ends at *","پایان *")}<input required type="datetime-local" value={form.ends_at} onChange={e=>update("ends_at",e.target.value)}/></label>
        <label>{label("Track","مسیر علمی")}<input value={form.track_name} onChange={e=>update("track_name",e.target.value)}/></label>
        <label>{label("Room","اتاق")}<input value={form.room_name} onChange={e=>update("room_name",e.target.value)}/></label>
        <label>{label("Speaker","سخنران")}<input value={form.speaker_name} onChange={e=>update("speaker_name",e.target.value)}/></label>
        <label>{label("Speaker title","سمت سخنران")}<input value={form.speaker_title} onChange={e=>update("speaker_title",e.target.value)}/></label>
        <label>{label("Institution","مؤسسه")}<input value={form.speaker_institution} onChange={e=>update("speaker_institution",e.target.value)}/></label>
        <label>{label("Moderator","مدیر نشست")}<input value={form.moderator_name} onChange={e=>update("moderator_name",e.target.value)}/></label>
      </div>
      <label>{label("Abstract / description","چکیده / توضیحات")}<textarea rows={3} value={form.abstract} onChange={e=>update("abstract",e.target.value)}/></label>
      <div className="agenda-form-grid">
        <label>{label("Meeting URL (HTTPS)","لینک جلسه (HTTPS)")}<input type="url" placeholder="https://" value={form.meeting_url} onChange={e=>update("meeting_url",e.target.value)}/></label>
        <label>{label("Recording URL (HTTPS)","لینک ضبط (HTTPS)")}<input type="url" placeholder="https://" value={form.recording_url} onChange={e=>update("recording_url",e.target.value)}/></label>
        <label>{label("Slides URL (HTTPS)","لینک اسلایدها (HTTPS)")}<input type="url" placeholder="https://" value={form.slides_url} onChange={e=>update("slides_url",e.target.value)}/></label>
      </div>
      <button type="submit" disabled={busy}>{label("Save as draft","ذخیره پیش‌نویس")}</button>
    </form>
    {message&&<p role="status" className="agenda-manager-message">{message}</p>}
    <div className="agenda-session-admin-list"><h3>{label("Existing sessions","نشست‌های ثبت‌شده")} · {sessions.length}</h3>
      {sessions.length===0&&!busy&&<p>{label("No sessions have been added yet.","هنوز نشستی ثبت نشده است.")}</p>}
      {sessions.map(s=><article key={s.id} className="agenda-admin-item"><div><strong>{s.title}</strong><p>{s.session_type} · {new Date(s.starts_at).toLocaleString(fa?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short",timeZone:s.timezone||"UTC"})} · {s.speaker_name||label("Speaker TBD","سخنران مشخص نشده")}</p><small>{s.status}</small></div><div className="agenda-admin-actions">{s.status==="draft"&&<button type="button" disabled={busy} onClick={()=>void status(s.id,"published")}>{label("Publish","انتشار")}</button>}{s.status==="published"&&<button type="button" disabled={busy} onClick={()=>void status(s.id,"live")}>{label("Mark live","شروع زنده")}</button>}{s.status==="live"&&<button type="button" disabled={busy} onClick={()=>void status(s.id,"completed")}>{label("Complete","پایان نشست")}</button>}{s.status!=="cancelled"&&s.status!=="completed"&&<button type="button" disabled={busy} onClick={()=>void status(s.id,"cancelled")}>{label("Cancel","لغو")}</button>}<button type="button" disabled={busy} onClick={()=>void remove(s.id)}>{label("Delete","حذف")}</button></div></article>)}
    </div>
    <style>{`.agenda-manager{margin:2rem 0}.agenda-manager-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.agenda-manager h2{margin:.4rem 0}.agenda-manager p{color:var(--muted,#9aa8b8);line-height:1.7}.agenda-manager button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.65rem .9rem;border-radius:9px;cursor:pointer}.agenda-manager button:disabled{opacity:.5}.agenda-form{margin:1.5rem 0;padding:1.2rem;border:1px solid rgba(130,170,190,.22);border-radius:16px;display:grid;gap:1rem}.agenda-form h3{margin:0}.agenda-form label{display:grid;gap:.4rem;font-size:.9rem}.agenda-form input,.agenda-form select,.agenda-form textarea{width:100%;min-width:0;padding:.7rem;border-radius:8px;border:1px solid rgba(130,170,190,.3);background:rgba(4,17,29,.55);color:inherit;font:inherit}.agenda-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}.agenda-session-admin-list{display:grid;gap:.8rem}.agenda-admin-item{padding:1rem;border:1px solid rgba(130,170,190,.2);border-radius:12px;display:flex;justify-content:space-between;gap:1rem;align-items:center}.agenda-admin-item p{margin:.3rem 0}.agenda-admin-actions{display:flex;flex-wrap:wrap;gap:.4rem}.agenda-manager-message{color:#69d8be!important}@media(max-width:700px){.agenda-form-grid{grid-template-columns:1fr}.agenda-admin-item,.agenda-manager-head{align-items:stretch;flex-direction:column}}`}</style>
  </section>;
}
