"use client";
import { useEffect, useState } from "react";
type Profile = {
  display_name: string; headline: string | null; institution: string | null; country: string | null; bio: string;
  expertise: string[]; orcid: string | null; researcher_id: string | null; lab_skills: string[]; career_history: string[];
  publication_links: string[]; collaboration_interests: string[]; website_url: string | null; scholar_url: string | null;
  linkedin_url: string | null; visibility: string; verification_status: string;
};
export default function MemberScientistProfileEditor({ fa }: { fa: boolean }) {
  const [profile,setProfile]=useState<Profile|null>(null),[busy,setBusy]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
  useEffect(()=>{let active=true;fetch("/api/connect/scientist-profile",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load profile.");if(active)setProfile(d.profile as Profile);}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Could not load profile.");}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[]);
  const lines=(key:keyof Profile)=>Array.isArray(profile?.[key])?(profile?.[key] as string[]).join("\n"):"";
  async function save(form:FormData){
    setSaving(true);setError("");setMessage("");
    const arr=(key:string)=>String(form.get(key)||"").split("\n").map(x=>x.trim()).filter(Boolean);
    const payload={display_name:form.get("display_name"),headline:form.get("headline"),institution:form.get("institution"),country:form.get("country"),bio:form.get("bio"),expertise:arr("expertise"),orcid:form.get("orcid"),researcher_id:form.get("researcher_id"),lab_skills:arr("lab_skills"),career_history:arr("career_history"),publication_links:arr("publication_links"),collaboration_interests:arr("collaboration_interests"),website_url:form.get("website_url"),scholar_url:form.get("scholar_url"),linkedin_url:form.get("linkedin_url")};
    try{const r=await fetch("/api/connect/scientist-profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Update failed.");setMessage(fa?"پروفایل علمی با موفقیت به‌روزرسانی شد.":"Scientist profile updated successfully.");}
    catch(e){setError(e instanceof Error?e.message:"Update failed.");}finally{setSaving(false);}
  }
  if(busy)return <p>{fa?"در حال بارگذاری پروفایل…":"Loading profile…"}</p>;
  if(!profile)return <div role="alert" className="event-form-error">{error}</div>;
  const label=(en:string,faText:string)=><>{fa?faText:en}</>;
  return <section className="intel-record event-submit-panel member-profile-editor">
    <p className="eyebrow">PCELL CONNECT · SCIENTIST PROFILE</p><h2>{label("Manage your scientist profile","مدیریت پروفایل پژوهشگر")}</h2>
    <p className="intel-sub">{label("Only your own editorially verified profile is editable here. Contact details, ownership, visibility and verification status are protected.","فقط پروفایل تأییدشده متعلق به حساب شما قابل ویرایش است. ایمیل تماس، مالکیت، وضعیت نمایش و تأیید علمی محافظت می‌شوند.")}</p>
    <p className="member-profile-status">{label("Directory visibility:","وضعیت نمایش:")} {profile.visibility} · {label("Review:","بررسی:")} {profile.verification_status}</p>
    <form className="event-submit-form" action={async data=>save(data)}>
      <div className="event-form-grid">
        <label>{label("Full name","نام کامل")}<input name="display_name" required minLength={2} maxLength={160} defaultValue={profile.display_name}/></label>
        <label>{label("Professional headline","عنوان تخصصی")}<input name="headline" maxLength={200} defaultValue={profile.headline||""}/></label>
        <label>{label("Institution","دانشگاه / سازمان")}<input name="institution" maxLength={200} defaultValue={profile.institution||""}/></label>
        <label>{label("Country","کشور")}<input name="country" maxLength={120} defaultValue={profile.country||""}/></label>
        <label>ORCID<input name="orcid" maxLength={19} placeholder="0000-0000-0000-0000" defaultValue={profile.orcid||""}/></label>
        <label>{label("Researcher ID","شناسه پژوهشگر")}<input name="researcher_id" maxLength={120} defaultValue={profile.researcher_id||""}/></label>
        <label>{label("Expertise (one per line)","حوزه‌های تخصصی (هر مورد در یک خط)")}<textarea name="expertise" rows={3} defaultValue={(profile.expertise||[]).join("\n")}/></label>
        <label>{label("Website (HTTPS)","وب‌سایت (HTTPS)")}<input name="website_url" type="url" defaultValue={profile.website_url||""}/></label>
        <label>Google Scholar<input name="scholar_url" type="url" defaultValue={profile.scholar_url||""}/></label>
        <label>LinkedIn<input name="linkedin_url" type="url" defaultValue={profile.linkedin_url||""}/></label>
      </div>
      <label className="event-description-label">{label("Laboratory and technical skills","مهارت‌های آزمایشگاهی و فنی")}<textarea name="lab_skills" rows={3} defaultValue={lines("lab_skills")}/></label>
      <label className="event-description-label">{label("Career and academic history","سوابق شغلی و علمی")}<textarea name="career_history" rows={3} defaultValue={lines("career_history")}/></label>
      <label className="event-description-label">{label("Publication links (HTTPS)","لینک مقالات (HTTPS)")}<textarea name="publication_links" rows={3} defaultValue={lines("publication_links")}/></label>
      <label className="event-description-label">{label("Research collaboration interests","علایق همکاری پژوهشی")}<textarea name="collaboration_interests" rows={3} defaultValue={lines("collaboration_interests")}/></label>
      <label className="event-description-label">{label("Scientific biography","معرفی علمی")}<textarea name="bio" rows={5} minLength={30} maxLength={3000} required defaultValue={profile.bio}/></label>
      <div className="event-form-footer"><button disabled={saving}>{saving?(fa?"در حال ذخیره…":"Saving…"):(fa?"ذخیره تغییرات":"Save changes")}</button></div>
    </form>
    {message&&<p className="event-form-success" role="status">{message}</p>}{error&&<p className="event-form-error" role="alert">{error}</p>}
  </section>;
}
