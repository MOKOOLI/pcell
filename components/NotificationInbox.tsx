"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
type Notification={id:number;notification_type:string;title:string;body:string;target_path:string;created_at:string;read_at:string|null};
export default function NotificationInbox({fa}:{fa:boolean}){
 const [items,setItems]=useState<Notification[]>([]),[unread,setUnread]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const t=(en:string,faText:string)=>fa?faText:en;
 async function load(){
  setLoading(true);setError("");
  try{const r=await fetch("/api/notifications",{cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load notifications");setItems(d.notifications||[]);setUnread(Number(d.unread_count||0));}
  catch(e){setError(e instanceof Error?e.message:"Unable to load notifications");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function mark(id:number){
  try{const r=await fetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to update notification");setItems(xs=>xs.map(x=>x.id===id?{...x,read_at:new Date().toISOString()}:x));setUnread(n=>Math.max(0,n-1));}
  catch(e){setError(e instanceof Error?e.message:"Unable to update notification");}
 }
 async function markAll(){
  try{const r=await fetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({mark_all:true})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to update notifications");setItems(xs=>xs.map(x=>({...x,read_at:x.read_at||new Date().toISOString()})));setUnread(0);}
  catch(e){setError(e instanceof Error?e.message:"Unable to update notifications");}
 }
 return <section className="pcell-notifications" dir={fa?"rtl":"ltr"}>
  <header><div><p className="eyebrow">PCELL CONNECT · INBOX</p><h1>{t("Notifications","اعلان‌ها")}</h1><p>{t("Updates about your scientific collaborations.","رویدادها و تغییرات مرتبط با همکاری‌های علمی شما.")}</p></div><div><strong>{unread}</strong> {t("unread","خوانده‌نشده")} <button type="button" onClick={()=>void markAll()} disabled={!unread}>{t("Mark all read","خواندن همه")}</button></div></header>
  {error&&<p role="alert">{error}</p>}
  {loading?<p>{t("Loading…","در حال بارگذاری…")}</p>:items.length?items.map(n=><article key={n.id} className={n.read_at?"is-read":"is-unread"}>
   <div><span className="notification-kind">{n.notification_type.replaceAll("_"," ")}</span><time dateTime={n.created_at}>{new Date(n.created_at).toLocaleString(fa?"fa-IR":"en-US")}</time></div>
   <h2>{n.title}</h2><p>{n.body}</p><footer>{!n.read_at&&<button type="button" onClick={()=>void mark(n.id)}>{t("Mark read","علامت‌گذاری به‌عنوان خوانده‌شده")}</button>}<Link href={n.target_path.startsWith("/")&&!n.target_path.startsWith("//")?n.target_path:"/"}>{t("Open","مشاهده")} →</Link></footer>
  </article>):<p>{t("You have no notifications yet.","هنوز اعلانی ندارید.")}</p>}
  <style>{".pcell-notifications{max-width:1000px;margin:2rem auto;padding:1rem}.pcell-notifications header{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem}.pcell-notifications header p{color:var(--muted,#9aa8b8)}.pcell-notifications article{padding:1rem;margin:.8rem 0;border:1px solid rgba(130,170,190,.25);border-radius:14px}.pcell-notifications article.is-unread{border-inline-start:4px solid #26b7a4;background:rgba(38,183,164,.06)}.pcell-notifications article>div,.pcell-notifications footer{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}.pcell-notifications time,.notification-kind{font-size:.82rem;color:var(--muted,#9aa8b8)}.pcell-notifications h2{font-size:1.08rem;margin:.8rem 0}.pcell-notifications article p{line-height:1.6}.pcell-notifications button,.pcell-notifications a{padding:.45rem .7rem;border-radius:8px;border:1px solid rgba(80,190,175,.35);background:rgba(20,160,145,.1);color:inherit;text-decoration:none;cursor:pointer}.pcell-notifications button:disabled{opacity:.45;cursor:not-allowed}"}</style>
 </section>;
}
