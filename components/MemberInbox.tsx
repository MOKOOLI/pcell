"use client";
import {useCallback,useEffect,useState} from "react";
type Conversation={id:number;status:string;initiator_user_id:string;peer_name:string|null;peer_headline:string|null;last_message:string|null;unread_count:number};
type Message={id:number;sender_user_id:string;body:string;created_at:string;read_at:string|null};
export default function MemberInbox({fa,currentUserId}:{fa:boolean;currentUserId:string}){
 const [items,setItems]=useState<Conversation[]>([]),[active,setActive]=useState<number|null>(null),[messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const t=(en:string,faText:string)=>fa?faText:en;
 const load=useCallback(async()=>{try{const r=await fetch("/api/connect/messages",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Inbox unavailable");setItems(d.conversations||[]);}catch(e){setError(e instanceof Error?e.message:"Inbox unavailable.");}},[]);
 const open=useCallback(async(id:number)=>{setActive(id);setError("");try{const r=await fetch(`/api/connect/messages?conversation_id=${id}`,{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Conversation unavailable");setMessages(d.messages||[]);await load();}catch(e){setError(e instanceof Error?e.message:"Conversation unavailable.");}},[load]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{if(active!==null)void open(active);},[active,open]);
 async function action(a:"accept"|"close"|"block"){
  if(active===null)return;setBusy(true);setError("");
  try{const r=await fetch("/api/connect/messages",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversation_id:active,action:a})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Action failed");await load();await open(active);}
  catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}
 }
 async function send(e:React.FormEvent){e.preventDefault();if(active===null||!draft.trim())return;setBusy(true);setError("");
  try{const r=await fetch("/api/connect/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"message",conversation_id:active,body:draft})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Message failed");setDraft("");await open(active);}
  catch(e){setError(e instanceof Error?e.message:"Message failed.");}finally{setBusy(false);}
 }
 const selected=items.find(x=>x.id===active)||null;
 return <section className="pcell-inbox" dir={fa?"rtl":"ltr"}>
  <header className="pcell-inbox-head"><div><p className="eyebrow">PCELL CONNECT · PRIVATE</p><h2>{t("Your conversations","گفت‌وگوهای شما")}</h2><p>{t("Private messages are visible only to conversation participants.","پیام‌های خصوصی فقط برای اعضای همان گفت‌وگو قابل مشاهده‌اند.")}</p></div><button type="button" onClick={()=>void load()}>{t("Refresh","به‌روزرسانی")}</button></header>
  {error&&<p role="alert" className="pcell-inbox-error">{error}</p>}
  <div className="pcell-inbox-layout"><aside className="pcell-inbox-list">
   {!items.length&&<p>{t("No conversations yet. Explore verified scientists to start a collaboration request.","هنوز گفت‌وگویی ندارید. برای آغاز همکاری به شبکه پژوهشگران مراجعه کنید.")}</p>}
   {items.map(c=><button type="button" key={c.id} className={active===c.id?"active":""} onClick={()=>setActive(c.id)}><strong>{c.peer_name||t("PCELL member","عضو PCELL")}</strong><small>{c.status==="pending"?(c.initiator_user_id===currentUserId?t("Request sent","درخواست ارسال‌شده"):t("New request","درخواست جدید")):c.status}</small><span>{c.last_message||""}</span>{c.unread_count>0&&<b>{c.unread_count}</b>}</button>)}
  </aside><div className="pcell-inbox-thread">
   {!selected?<p>{t("Select a conversation to view messages.","برای مشاهده پیام‌ها یک گفت‌وگو را انتخاب کنید.")}</p>:<>
    <div className="pcell-thread-head"><div><strong>{selected.peer_name||t("PCELL member","عضو PCELL")}</strong><small>{selected.peer_headline||selected.status}</small></div>
     {selected.status==="pending"&&selected.initiator_user_id!==currentUserId&&<button disabled={busy} onClick={()=>void action("accept")}>{t("Accept request","پذیرش درخواست")}</button>}
     {selected.status!=="blocked"&&selected.status!=="closed"&&<button disabled={busy} onClick={()=>void action("block")}>{t("Block","مسدودکردن")}</button>}
    </div>
    <div className="pcell-thread-messages">{messages.map(m=><article key={m.id} className={m.sender_user_id===currentUserId?"mine":""}><p>{m.body}</p><time>{new Date(m.created_at).toLocaleString(fa?"fa-IR":"en-US")}</time></article>)}</div>
    {selected.status==="accepted"?<form onSubmit={send} className="pcell-thread-compose"><textarea value={draft} maxLength={4000} rows={2} placeholder={t("Write a private message…","پیام خصوصی خود را بنویسید…")} onChange={e=>setDraft(e.target.value)}/><button disabled={busy||!draft.trim()}>{t("Send","ارسال")}</button></form>:<p className="pcell-thread-note">{selected.status==="pending"?t("Messaging continues after the recipient accepts the request.","ادامه پیام‌رسانی پس از پذیرش درخواست توسط گیرنده امکان‌پذیر است."):t("This conversation is not accepting new messages.","این گفت‌وگو پیام جدید نمی‌پذیرد.")}</p>}
   </>}
  </div></div>
  <style>{`.pcell-inbox{margin:2rem 0}.pcell-inbox-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.pcell-inbox-head h2{margin:.4rem 0}.pcell-inbox-head p{color:var(--muted,#9aa8b8)}.pcell-inbox button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.6rem .8rem;border-radius:9px;cursor:pointer}.pcell-inbox button:disabled{opacity:.5}.pcell-inbox-layout{display:grid;grid-template-columns:minmax(220px,.8fr) minmax(0,1.8fr);gap:1rem;min-height:420px}.pcell-inbox-list,.pcell-inbox-thread{border:1px solid rgba(130,170,190,.22);border-radius:14px;padding:.8rem;min-width:0}.pcell-inbox-list{display:flex;flex-direction:column;gap:.5rem}.pcell-inbox-list>button{text-align:start;display:grid;gap:.3rem;position:relative}.pcell-inbox-list>button.active{border-color:rgba(80,210,190,.8);background:rgba(20,160,145,.2)}.pcell-inbox-list small,.pcell-inbox-list span,.pcell-thread-head small{color:var(--muted,#9aa8b8)}.pcell-inbox-list span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pcell-inbox-list b{position:absolute;inset-inline-end:.5rem;top:.5rem}.pcell-inbox-thread{display:flex;flex-direction:column;gap:.8rem}.pcell-thread-head{display:flex;justify-content:space-between;gap:.6rem;align-items:center;flex-wrap:wrap;border-bottom:1px solid rgba(130,170,190,.2);padding-bottom:.7rem}.pcell-thread-head>div{display:grid;gap:.25rem}.pcell-thread-messages{display:flex;flex-direction:column;gap:.6rem;flex:1;max-height:430px;overflow:auto}.pcell-thread-messages article{max-width:82%;align-self:flex-start;background:rgba(130,170,190,.12);padding:.5rem .75rem;border-radius:12px}.pcell-thread-messages article.mine{align-self:flex-end;background:rgba(20,160,145,.2)}.pcell-thread-messages p{margin:.2rem 0;white-space:pre-wrap;overflow-wrap:anywhere}.pcell-thread-messages time{font-size:.72rem;color:var(--muted,#9aa8b8)}.pcell-thread-compose{display:flex;gap:.5rem;align-items:end}.pcell-thread-compose textarea{flex:1;min-width:0;background:rgba(4,17,29,.55);border:1px solid rgba(130,170,190,.3);color:inherit;border-radius:9px;padding:.7rem;font:inherit}.pcell-thread-note,.pcell-inbox-error{color:var(--muted,#9aa8b8)}@media(max-width:720px){.pcell-inbox-layout{grid-template-columns:1fr}.pcell-inbox-list{max-height:240px;overflow:auto}.pcell-inbox-head{flex-direction:column}}`}</style>
 </section>;
}
