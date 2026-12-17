"use client";
import {useCallback,useEffect,useState} from "react";
type Question={id:number;event_id:number;event_title:string;display_name:string|null;question:string;is_anonymous:boolean;status:string;answer:string|null;created_at:string};
export default function ScientificQAModeration({fa}:{fa:boolean}){
 const [items,setItems]=useState<Question[]>([]),[answers,setAnswers]=useState<Record<number,string>>({});
 const [filter,setFilter]=useState("pending_review"),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const load=useCallback(async()=>{setBusy(true);try{const r=await fetch("/api/editorial/scientific-questions",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Load failed");setItems(d.questions||[]);}catch(e){setMessage(e instanceof Error?e.message:"Unable to load questions.");}finally{setBusy(false);}},[]);
 useEffect(()=>{void load();},[load]);
 async function moderate(id:number,status:"approved"|"answered"|"rejected"){
  setBusy(true);setMessage("");
  try{const answer=answers[id]||"";const r=await fetch("/api/editorial/scientific-questions",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status,answer})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Update failed");setMessage(fa?"وضعیت پرسش به‌روزرسانی شد.":"Question updated.");await load();}
  catch(e){setMessage(e instanceof Error?e.message:"Unable to update question.");}finally{setBusy(false);}
 }
 const visible=items.filter(q=>filter==="all"||q.status===filter);
 const t=(en:string,faText:string)=>fa?faText:en;
 return <section className="scientific-qa-admin" dir={fa?"rtl":"ltr"}>
  <header className="qa-admin-head"><div><p className="eyebrow">PCELL · SCIENTIFIC COMMUNITY</p><h2>{t("Scientific Q&A moderation","مدیریت پرسش‌وپاسخ علمی")}</h2><p>{t("Review community questions, publish suitable questions and add evidence-based answers.","پرسش‌های جامعه علمی را بررسی کنید، پرسش‌های مناسب را منتشر و پاسخ مستند اضافه کنید.")}</p></div><button type="button" onClick={()=>void load()} disabled={busy}>{t("Refresh","به‌روزرسانی")}</button></header>
  <div className="qa-admin-filters">{[["pending_review",t("Pending","در انتظار")],["approved",t("Published / unanswered","منتشرشده / بی‌پاسخ")],["answered",t("Answered","پاسخ‌داده‌شده")],["rejected",t("Rejected","ردشده")],["all",t("All","همه")]].map(([v,label])=><button type="button" key={v} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{label} · {v==="all"?items.length:items.filter(q=>q.status===v).length}</button>)}</div>
  {message&&<p role="status" className="qa-admin-message">{message}</p>}
  <div className="qa-admin-list">{visible.map(q=><article key={q.id} className="qa-admin-card">
   <div className="qa-admin-meta"><span>{q.event_title}</span><span>{q.status}</span><time>{new Date(q.created_at).toLocaleString(fa?"fa-IR":"en-US")}</time></div>
   <p className="qa-admin-author">{q.is_anonymous?t("Anonymous","ناشناس"):q.display_name||t("Guest","مهمان")}</p>
   <h3>{q.question}</h3>
   {q.answer&&<blockquote>{q.answer}</blockquote>}
   {q.status!=="rejected"&&q.status!=="answered"&&<div className="qa-admin-answer"><label>{t("Editorial answer (optional unless answering)","پاسخ تحریریه (برای ثبت پاسخ الزامی)") }<textarea rows={3} maxLength={5000} value={answers[q.id]??q.answer??""} onChange={e=>setAnswers(s=>({...s,[q.id]:e.target.value}))}/></label></div>}
   <div className="qa-admin-actions">
    {q.status==="pending_review"&&<button disabled={busy} onClick={()=>void moderate(q.id,"approved")}>{t("Approve & publish","تأیید و انتشار")}</button>}
    {q.status!=="rejected"&&q.status!=="answered"&&<button disabled={busy} onClick={()=>void moderate(q.id,"answered")}>{t("Publish answer","انتشار پاسخ")}</button>}
    {q.status!=="rejected"&&<button disabled={busy} className="qa-reject" onClick={()=>void moderate(q.id,"rejected")}>{t("Reject","رد پرسش")}</button>}
   </div>
  </article>)}
  {!visible.length&&<p className="intel-empty">{t("No questions in this view.","پرسشی در این فهرست وجود ندارد.")}</p>}</div>
  <style>{`.scientific-qa-admin{margin:2rem 0}.qa-admin-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.qa-admin-head h2{margin:.4rem 0}.qa-admin-head p{color:var(--muted,#9aa8b8);line-height:1.7}.scientific-qa-admin button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.6rem .85rem;border-radius:9px;cursor:pointer}.scientific-qa-admin button:disabled{opacity:.5}.qa-admin-filters,.qa-admin-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}.qa-admin-filters button[aria-pressed=true]{background:rgba(40,190,170,.28);border-color:rgba(80,210,190,.8)}.qa-admin-card{padding:1.2rem;margin:.9rem 0;border:1px solid rgba(130,170,190,.22);border-radius:14px}.qa-admin-meta{display:flex;gap:.8rem;flex-wrap:wrap;color:var(--muted,#9aa8b8);font-size:.82rem}.qa-admin-card h3{font-size:1.05rem;line-height:1.7}.qa-admin-author{font-size:.85rem;color:var(--muted,#9aa8b8)}.qa-admin-answer label{display:grid;gap:.5rem}.qa-admin-answer textarea{width:100%;padding:.75rem;border-radius:8px;border:1px solid rgba(130,170,190,.3);background:rgba(4,17,29,.55);color:inherit;font:inherit}.qa-reject{border-color:rgba(230,110,110,.4)!important}.qa-admin-message{color:#69d8be!important}@media(max-width:700px){.qa-admin-head{flex-direction:column}}`}</style>
 </section>;
}
