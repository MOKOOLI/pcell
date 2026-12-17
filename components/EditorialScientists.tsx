"use client";

import { useEffect, useState } from "react";

type Lang = "fa" | "en";
type Profile = {
  id:number; display_name:string; headline:string|null; institution:string|null;
  country:string|null; bio:string; expertise:string[]; orcid:string|null;
  website_url:string|null; scholar_url:string|null; linkedin_url:string|null;
  verification_status:string; visibility:string; created_at:string;
};

export default function EditorialScientists({lang}:{lang:Lang}) {
  const fa=lang==="fa";
  const t=(en:string,faText:string)=>fa?faText:en;
  const [profiles,setProfiles]=useState<Profile[]>([]);
  const [busy,setBusy]=useState<number|null>(null);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  async function load(){
    try{
      const response=await fetch("/api/editorial/scientists",{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||t("Could not load scientist profiles.","بارگذاری پروفایل پژوهشگران ممکن نشد"));
      setProfiles(data.profiles||[]);setFailed(false);
    }catch(error){setFailed(true);setMessage(error instanceof Error?error.message:t("Unable to load profiles.","بارگذاری پروفایل‌ها انجام نشد"));}
  }
  useEffect(()=>{void load();},[]);
  async function review(id:number,action:"approve"|"reject"){
    setBusy(id);setMessage("");
    try{
      const response=await fetch("/api/editorial/scientists",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||t("Review failed.","بررسی انجام نشد"));
      await load();setMessage(action==="approve"?t("Profile verified and published.","پروفایل تأیید و منتشر شد."):t("Profile rejected and kept private.","پروفایل رد شد و خصوصی باقی ماند."));
    }catch(error){setMessage(error instanceof Error?error.message:t("Review failed.","بررسی انجام نشد"));}
    finally{setBusy(null);}
  }
  const pending=profiles.filter(profile=>profile.verification_status==="pending");
  return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
    <header className="intel-header"><div><p className="eyebrow">PCELL EDITORIAL STUDIO</p><h1>{t("Scientist profile moderation","مدیریت و بررسی پروفایل پژوهشگران")}</h1><p className="intel-sub">{t("Verify scientific identity and public profile details before publication. Contact emails are never shown in this review list.","هویت علمی و اطلاعات عمومی را پیش از انتشار بررسی کنید. ایمیل‌های تماس در این فهرست نمایش داده نمی‌شوند.")}</p></div><button className="event-refresh" type="button" onClick={()=>void load()}>{t("Refresh","به‌روزرسانی")} ↻</button></header>
    <section className="intel-stats"><div><span>{t("Awaiting review","در انتظار بررسی")}</span><strong>{pending.length}</strong></div><div><span>{t("Verified & public","تأییدشده و عمومی")}</span><strong>{profiles.filter(profile=>profile.verification_status==="verified"&&profile.visibility==="public").length}</strong></div><div><span>{t("Rejected","ردشده")}</span><strong>{profiles.filter(profile=>profile.verification_status==="rejected").length}</strong></div><div><span>{t("Total loaded","کل موارد")}</span><strong>{profiles.length}</strong></div></section>
    {message&&<p role="status" className={failed?"event-form-error":"event-form-success"}>{message}</p>}
    {pending.length===0&&!failed&&<div className="intel-empty">{t("No scientist profiles are waiting for review.","هیچ پروفایل پژوهشی در انتظار بررسی نیست.")}</div>}
    <div className="trial-intel-grid">{pending.map(profile=><article className="intel-record" key={profile.id}>
      <div className="intel-record-meta"><span>{t("Pending verification","در انتظار تأیید")}</span><time>{new Date(profile.created_at).toLocaleString(fa?"fa-IR":"en-US")}</time></div>
      <h2>{profile.display_name}</h2>{profile.headline&&<p><strong>{profile.headline}</strong></p>}
      <p>{[profile.institution,profile.country].filter(Boolean).join(" · ")}</p><p>{profile.bio}</p>
      {profile.expertise?.length>0&&<div className="pipeline-meta">{profile.expertise.map(item=><span key={item}>{item}</span>)}</div>}
      <p className="event-profile-links">{profile.orcid&&<a href={`https://orcid.org/${profile.orcid}`} target="_blank" rel="noopener noreferrer">ORCID ↗</a>}{profile.website_url&&<a href={profile.website_url} target="_blank" rel="noopener noreferrer">{t("Website","وب‌سایت")} ↗</a>}{profile.scholar_url&&<a href={profile.scholar_url} target="_blank" rel="noopener noreferrer">Scholar ↗</a>}{profile.linkedin_url&&<a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}</p>
      <div className="event-review-actions"><button type="button" disabled={busy===profile.id} onClick={()=>void review(profile.id,"approve")}>{t("Verify & publish","تأیید و انتشار")}</button><button type="button" className="event-reject" disabled={busy===profile.id} onClick={()=>void review(profile.id,"reject")}>{t("Reject","رد کردن")}</button></div>
    </article>)}</div>
  </main>;
}
