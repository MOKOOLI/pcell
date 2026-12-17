"use client";
import {useState} from "react";
export default function ScientistMessageButton({profileId,fa}:{profileId:number;fa:boolean}){
 const [open,setOpen]=useState(false),[body,setBody]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const t=(en:string,faText:string)=>fa?faText:en;
 async function send(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");
  try{const r=await fetch("/api/connect/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"request",profile_id:profileId,body})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");setMessage(t("Collaboration request sent. Check your inbox for replies.","درخواست همکاری ارسال شد. پاسخ‌ها را در صندوق پیام‌ها ببینید."));setBody("");setOpen(false);}
  catch(e){setMessage(e instanceof Error?e.message:t("Could not send request.","ارسال درخواست ممکن نشد."));}finally{setBusy(false);}
 }
 return <div className="scientist-message-entry"><button type="button" onClick={()=>setOpen(x=>!x)}>{t("Request collaboration","درخواست همکاری")}</button>{open&&<form onSubmit={send}><label>{t("Introduce your research interest","زمینه همکاری موردنظر را معرفی کنید")}<textarea required minLength={10} maxLength={4000} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></label><button disabled={busy||body.trim().length<10}>{t("Send request","ارسال درخواست")}</button></form>}{message&&<p role="status">{message}</p>}<style>{`.scientist-message-entry{margin-top:.7rem}.scientist-message-entry form{display:grid;gap:.5rem;margin-top:.6rem}.scientist-message-entry label{display:grid;gap:.4rem}.scientist-message-entry textarea{width:100%;padding:.65rem;border-radius:8px;background:rgba(4,17,29,.55);color:inherit;border:1px solid rgba(130,170,190,.3);font:inherit}.scientist-message-entry button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.55rem .8rem;border-radius:8px;cursor:pointer}`}</style></div>;
}
