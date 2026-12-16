"use client";
import { FormEvent, useState } from "react";

export default function ScientistProfileForm({fa}:{fa:boolean}) {
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); setBusy(true);setError("");setMessage("");
  const expertise=String(data.get("expertise")||"").split(",").map(x=>x.trim()).filter(Boolean);
  try{
   const response=await fetch("/api/scientists",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    name:data.get("name"),email:data.get("email"),headline:data.get("headline"),institution:data.get("institution"),country:data.get("country"),bio:data.get("bio"),expertise,orcid:data.get("orcid"),websiteUrl:data.get("websiteUrl"),scholarUrl:data.get("scholarUrl"),linkedinUrl:data.get("linkedinUrl"),consent:data.get("consent")==="on",websiteTrap:data.get("websiteTrap")
   })});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Submission failed.");
   setMessage(fa?"درخواست پروفایل ارسال شد و پس از بررسی علمی قابل انتشار خواهد بود.":"Profile submitted. It will be reviewed before it can appear publicly.");form.reset();
  }catch(e){setError(e instanceof Error?e.message:"Submission failed.");}finally{setBusy(false);}
 }
 return <section className="intel-record event-submit-panel" id="scientist-profile-form">
  <p className="eyebrow">JOIN THE PCELL SCIENTIFIC NETWORK</p>
  <h2>{fa?"درخواست ایجاد پروفایل پژوهشگر":"Request a scientist profile"}</h2>
  <p className="intel-sub">{fa?"درخواست باید تخصص صریح در سلول‌درمانی یا ژن‌درمانی را توضیح دهد. پروفایل تا زمان بررسی و تأیید علمی خصوصی باقی می‌ماند.":"Profiles must describe explicit cell- or gene-therapy expertise. They remain private and pending review until editorial verification."}</p>
  <form className="event-submit-form" onSubmit={submit}>
   <div className="event-form-grid">
    <label>{fa?"نام کامل":"Full name"}<input name="name" required minLength={2} maxLength={160}/></label>
    <label>{fa?"ایمیل تماس":"Contact email"}<input name="email" type="email" required maxLength={254}/></label>
    <label>{fa?"عنوان تخصصی":"Professional headline"}<input name="headline" maxLength={200}/></label>
    <label>{fa?"دانشگاه / سازمان":"Institution"}<input name="institution" maxLength={200}/></label>
    <label>{fa?"کشور":"Country"}<input name="country" maxLength={120}/></label>
    <label>ORCID<input name="orcid" placeholder="0000-0000-0000-0000" maxLength={30}/></label>
    <label>{fa?"تخصص در سلول‌درمانی یا ژن‌درمانی (با کاما جدا کنید)":"CGT expertise (comma-separated)"}<input name="expertise" placeholder="CAR-T, MSC, Gene editing"/></label>
    <label>{fa?"وب‌سایت":"Website"}<input name="websiteUrl" type="url" placeholder="https://"/></label>
    <label>Google Scholar<input name="scholarUrl" type="url" placeholder="https://"/></label>
    <label>LinkedIn<input name="linkedinUrl" type="url" placeholder="https://"/></label>
   </div>
   <label className="event-description-label">{fa?"معرفی کوتاه علمی":"Short scientific biography"}<textarea name="bio" rows={5} minLength={30} maxLength={3000} required/></label>
   <label className="event-consent"><input type="checkbox" name="consent" required/><span>{fa?"با پردازش اطلاعات برای بررسی و مدیریت درخواست پروفایل موافقم.":"I consent to processing my details to review and manage this profile request."}</span></label>
   <label className="event-honeypot" aria-hidden="true">Website<input name="websiteTrap" tabIndex={-1} autoComplete="off"/></label>
   <div className="event-form-footer"><button disabled={busy}>{busy?(fa?"در حال ارسال…":"Submitting…"):(fa?"ارسال درخواست":"Submit profile request")}</button></div>
  </form>
  {message&&<p className="event-form-success" role="status">{message}</p>}{error&&<p className="event-form-error" role="alert">{error}</p>}
 </section>;
}
