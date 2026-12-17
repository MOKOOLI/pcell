"use client";
import {useState} from "react";
export default function LinkScientistProfile({fa}:{fa:boolean}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function link(){setBusy(true);setMessage("");try{const r=await fetch("/api/connect/profile-link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});const d=await r.json();if(!r.ok)throw new Error(d.error||"No matching profile found.");setMessage(fa?"پروفایل علمی به حساب شما متصل شد.":"Scientist profile linked to your account.");}catch(e){setMessage(e instanceof Error?e.message:"Could not link profile.");}finally{setBusy(false);}}
 return <div className="member-profile-link"><button type="button" onClick={()=>void link()} disabled={busy}>{busy?(fa?"در حال اتصال...":"Linking..."):(fa?"اتصال پروفایل علمی":"Link scientist profile")}</button>{message&&<p role="status">{message}</p>}</div>;
}
