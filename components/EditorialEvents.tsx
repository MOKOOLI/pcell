"use client";
import { useEffect,useState } from "react";
type EventRow={id:number;title:string;description:string;organizer:string;organizer_email:string|null;start_at:string;end_at:string|null;timezone:string;event_format:string;venue:string|null;country:string|null;modalities:string[];event_url:string;registration_url:string|null;meeting_url:string|null;recording_url:string|null;status:string;submitted_by_email:string|null;created_at:string};
export default function EditorialEvents(){
 const [events,setEvents]=useState<EventRow[]>([]),[busy,setBusy]=useState<number|null>(null),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
 async function load(){try{const r=await fetch("/api/editorial/events",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Could not load events");setEvents(j.events||[]);setFailed(false);}catch(e){setFailed(true);setMessage(e instanceof Error?e.message:"Unable to load event queue.");}}
 useEffect(()=>{void load();},[]);
 async function review(id:number,status:"published"|"rejected"|"cancelled"){setBusy(id);setMessage("");try{const r=await fetch("/api/editorial/events",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Review failed");await load();setMessage("Event status updated.");}catch(e){setMessage(e instanceof Error?e.message:"Review failed.");}finally{setBusy(null);}}
 const pending=events.filter(e=>e.status==="pending_review");
 return <main className="intel-wrap" dir="ltr">
  <header className="intel-header"><div><p className="eyebrow">PCELL EDITORIAL STUDIO</p><h1>Events moderation</h1><p className="intel-sub">Review community-submitted events before they appear in the public calendar.</p></div><button className="event-refresh" onClick={()=>void load()}>Refresh ↻</button></header>
  <section className="intel-stats"><div><span>Awaiting review</span><strong>{pending.length}</strong></div><div><span>Published</span><strong>{events.filter(e=>e.status==="published").length}</strong></div><div><span>Rejected</span><strong>{events.filter(e=>e.status==="rejected").length}</strong></div><div><span>Total loaded</span><strong>{events.length}</strong></div></section>
  {message&&<p role="status" className={failed?"event-form-error":"event-form-success"}>{message}</p>}
  {pending.length===0&&!failed&&<div className="intel-empty">No event submissions are waiting for review.</div>}
  <div className="trial-intel-grid">{pending.map(e=><article className="intel-record" key={e.id}>
   <div className="intel-record-meta"><span>{e.event_format.replace("_"," ")}</span><time>{new Date(e.start_at).toLocaleString()}</time></div>
   <h2>{e.title}</h2><p>{e.description}</p><p><strong>{e.organizer}</strong>{e.country?" · "+e.country:""}{e.venue?" · "+e.venue:""}</p>
   <p className="feed-source">{(e.modalities||[]).join(" · ")}{e.organizer_email?" · "+e.organizer_email:""}</p>
   <p><a href={e.event_url} target="_blank" rel="noopener noreferrer">Official event page ↗</a>{e.registration_url&&<> · <a href={e.registration_url} target="_blank" rel="noopener noreferrer">Registration ↗</a></>}{e.meeting_url&&<> · <a href={e.meeting_url} target="_blank" rel="noopener noreferrer">Meeting link (private review) ↗</a></>}</p>
   <div className="event-review-actions"><button disabled={busy===e.id} onClick={()=>void review(e.id,"published")}>Approve & publish</button><button disabled={busy===e.id} className="event-reject" onClick={()=>void review(e.id,"rejected")}>Reject</button></div>
  </article>)}</div>
 </main>;
}
