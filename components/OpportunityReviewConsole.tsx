"use client";
import { useState } from "react";
import Link from "next/link";

type Opportunity = {
 id:number; opportunity_type:string; title:string; title_fa:string|null; summary:string; summary_fa:string|null;
 modalities:string[]; organization:string|null; country:string|null; remote:boolean; project_stage:string|null;
 funding_amount:string|null; funding_currency:string|null; deadline:string|null; source_url:string|null;
 application_url:string|null; contact_email:string|null; source_key:string|null; external_id:string|null;
 source_attribution:string|null; submitter_name:string|null; submitter_email:string|null; created_at:string;
};

export default function OpportunityReviewConsole({fa}:{fa:boolean}) {
 const [token,setToken]=useState("");
 const [items,setItems]=useState<Opportunity[]>([]);
 const [busy,setBusy]=useState(false);
 const [loaded,setLoaded]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const [notes,setNotes]=useState<Record<number,string>>({});
 const label=(en:string,faText:string)=>fa?faText:en;

 async function loadQueue() {
  if(!token.trim()){setError(label("Enter the editorial token first.","ابتدا رمز بررسی تحریریه را وارد کنید."));return;}
  setBusy(true);setError("");setMessage("");
  try {
   const response=await fetch("/api/opportunities/review",{headers:{Authorization:"Bearer "+token.trim()},cache:"no-store"});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Could not load queue.");
   setItems(data.opportunities||[]);setLoaded(true);
   setMessage(label("Review queue refreshed.","صف بررسی به‌روزرسانی شد."));
  } catch(e) {setItems([]);setLoaded(false);setError(e instanceof Error?e.message:label("Could not load queue.","بارگذاری صف بررسی انجام نشد."));}
  finally{setBusy(false);}
 }

 async function decide(id:number,status:"published"|"rejected") {
  setBusy(true);setError("");setMessage("");
  try {
   const response=await fetch("/api/opportunities/review",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token.trim()},body:JSON.stringify({id,status,note:notes[id]||""})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Review action failed.");
   setItems(current=>current.filter(item=>item.id!==id));
   setMessage(status==="published"?label("Opportunity published.","فرصت منتشر شد."):label("Opportunity rejected.","پیشنهاد رد شد."));
  } catch(e) {setError(e instanceof Error?e.message:label("Review action failed.","ثبت تصمیم انجام نشد."));}
  finally{setBusy(false);}
 }

 const typeLabel=(type:string)=>({
  job:label("Job","شغل"),internship:label("Internship","کارآموزی"),phd:label("PhD","دکتری"),
  postdoc:label("Postdoc","پسادکتری"),scholarship:label("Scholarship","بورسیه"),grant:label("Grant","گرنت"),
  investment_project:label("Investment project","طرح سرمایه‌پذیر"),partnership:label("Partnership","همکاری"),
  collaboration:label("Research collaboration","همکاری پژوهشی"),training:label("Training","آموزش"),
 } as Record<string,string>)[type]||type;

 return <section className="intel-wrap" dir={fa?"rtl":"ltr"} lang={fa?"fa":"en"}>
  <header className="intel-header"><div><p className="eyebrow">PCELL / PRIVATE EDITORIAL WORKSPACE</p><h1>{label("CGT opportunity review queue","صف بررسی فرصت‌های سلول‌درمانی و ژن‌درمانی")}</h1><p className="intel-sub">{label("Only authorized editors can view submitter details or publish a listing. The token is held in this page's memory only and is not stored.","فقط ویراستار مجاز می‌تواند اطلاعات ارسال‌کننده را ببیند یا فرصت را منتشر کند. رمز فقط در حافظه همین صفحه نگه داشته می‌شود و ذخیره دائمی نمی‌شود.")}</p></div><Link className="intel-lang" href={fa?"/en/editorial/opportunities":"/fa/editorial/opportunities"}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-record">
   <label style={{display:"grid",gap:8}}>{label("Editorial access token","رمز دسترسی تحریریه")}<input type="password" autoComplete="off" value={token} onChange={e=>{setToken(e.target.value);setItems([]);setLoaded(false);setMessage("");setError("");}} placeholder="PCELL_OPPORTUNITY_REVIEW_TOKEN"/></label>
   <div className="event-review-actions"><button type="button" disabled={busy} onClick={loadQueue}>{busy?label("Loading…","در حال بارگذاری…"):label("Load pending opportunities","بارگذاری پیشنهادهای در انتظار")}</button></div>
   {message&&<p className="event-form-success" role="status">{message}</p>}
   {error&&<p className="event-form-error" role="alert">{error}</p>}
   <p className="intel-sub">{label("Queue items: ","تعداد موارد در صف: ")}{items.length}</p>
  </section>
  {items.map(item=><article className="intel-record" key={item.id}>
   <p className="eyebrow">#{item.id} · {typeLabel(item.opportunity_type)} · {item.source_key||label("Community submission","ارسال جامعه علمی")}</p>
   <h2>{fa&&item.title_fa?item.title_fa:item.title}</h2>
   <p>{fa&&item.summary_fa?item.summary_fa:item.summary}</p>
   <p className="intel-sub">{[item.organization,item.country,item.project_stage,(item.modalities||[]).join(" · ")].filter(Boolean).join(" · ")}</p>
   <p className="intel-sub">{item.submitter_name||"—"} · {item.submitter_email||label("Imported source record","رکورد واردشده از منبع")}</p>
   <p className="intel-sub">{item.external_id||""}{item.deadline?" · "+label("Deadline: ","مهلت: ")+new Date(item.deadline).toLocaleDateString(fa?"fa-IR":"en-US"):""}</p>
   {item.source_attribution&&<p className="intel-sub">{item.source_attribution}</p>}
   <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>{item.source_url&&<a href={item.source_url} target="_blank" rel="noopener noreferrer">{label("Official source ↗","منبع رسمی ↗")}</a>}{item.application_url&&<a href={item.application_url} target="_blank" rel="noopener noreferrer">{label("Application / details ↗","درخواست / جزئیات ↗")}</a>}{item.contact_email&&<a href={"mailto:"+item.contact_email}>{label("Public contact ↗","تماس عمومی ↗")}</a>}</div>
   <label className="event-description-label" style={{display:"grid",gap:6,marginTop:12}}>{label("Internal review note (optional)","یادداشت داخلی بررسی (اختیاری)")}<textarea rows={2} maxLength={2000} value={notes[item.id]||""} onChange={e=>setNotes(current=>({...current,[item.id]:e.target.value}))}/></label>
   <div className="event-review-actions"><button type="button" disabled={busy} onClick={()=>decide(item.id,"published")}>{label("Approve & publish","تأیید و انتشار")}</button><button type="button" className="event-reject" disabled={busy} onClick={()=>decide(item.id,"rejected")}>{label("Reject","رد کردن")}</button></div>
  </article>)}
  {items.length===0&&<p className="intel-empty">{loaded?label("No pending submissions.","هیچ پیشنهاد در انتظاری وجود ندارد."):label("Load the queue to view pending submissions.","برای مشاهده پیشنهادهای در انتظار، صف را بارگذاری کنید.")}</p>}
 </section>;
}
