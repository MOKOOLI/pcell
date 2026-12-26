"use client";
import { FormEvent, useEffect, useState } from "react";
type Props = { fa: boolean };
const modalities = ["CAR-T","TCR-T","TIL","NK","MSC","HSC/HSCT","iPSC","Gene therapy","Gene editing"];
export default function EventSubmissionForm({ fa }: Props) {
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false),[timezone,setTimezone]=useState("UTC"),[emailFallback,setEmailFallback]=useState("");
 useEffect(()=>{setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");},[]);
 const label=(en:string,faText:string)=>fa?faText:en;
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setBusy(true);setMessage("");setError(false);setEmailFallback("");
  const formElement=event.currentTarget;
  const form=new FormData(formElement);
  const payload={title:form.get("title"),description:form.get("description"),organizer:form.get("organizer"),email:form.get("email"),startAt:form.get("startAt"),endAt:form.get("endAt"),timezone:form.get("timezone"),format:form.get("format"),venue:form.get("venue"),country:form.get("country"),modalities:form.getAll("modalities"),eventUrl:form.get("eventUrl"),registrationUrl:form.get("registrationUrl"),meetingUrl:form.get("meetingUrl"),website:form.get("website"),consent:form.get("consent")==="on"};
  try{const response=await fetch("/api/events/submissions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error||"Submission failed");setMessage(label("Your event has been submitted for PCELL editorial review.","پیشنهاد شما ثبت شد و پس از بررسی تیم علمی PCELL منتشر خواهد شد."));formElement.reset();}
  catch(e){
   setError(true);
   setMessage(e instanceof Error?e.message:label("Could not submit the event.","ثبت رویداد انجام نشد."));
   const lines=[
    "PCELL event / expert session proposal",
    `Title: ${String(payload.title || "")}`,
    `Organizer: ${String(payload.organizer || "")}`,
    `Contact email: ${String(payload.email || "")}`,
    `Format: ${String(payload.format || "")}`,
    `Start: ${String(payload.startAt || "")} (${String(payload.timezone || "UTC")})`,
    `End: ${String(payload.endAt || "Not specified")}`,
    `Country/region: ${String(payload.country || "Not specified")}`,
    `Venue: ${String(payload.venue || "Not specified")}`,
    `Modalities: ${(payload.modalities as string[]).join(", ") || "Not specified"}`,
    `Official event page: ${String(payload.eventUrl || "")}`,
    `Registration page: ${String(payload.registrationUrl || "Not provided")}`,
    `Meeting link: ${String(payload.meetingUrl || "Not provided")}`,
    "",
    "Description:",
    String(payload.description || ""),
    "",
    "I confirm that I am submitting this information for PCELL editorial review."
   ];
   const subject=label("PCELL event / expert session proposal","پیشنهاد رویداد یا نشست تخصصی برای PCELL");
   setEmailFallback("mailto:Gcelltherapy@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(lines.join("\\n")));
  }
  finally{setBusy(false);}
 }
 return <section className="intel-record event-submit-panel" id="submit-event" style={{marginTop:30}}>
  <p className="eyebrow">CONTRIBUTE TO THE SCIENTIFIC COMMUNITY</p>
  <h2>{label("Submit an event or propose an expert session","ثبت رویداد یا پیشنهاد نشست تخصصی")}</h2>
  <p className="intel-sub">{label("Societies, universities, research groups and companies can submit cell- or gene-therapy events. Every submission is reviewed before publication.","انجمن‌ها، دانشگاه‌ها، گروه‌های پژوهشی و شرکت‌ها می‌توانند رویدادهای مرتبط با سلول‌درمانی یا ژن‌درمانی را ارسال کنند. همه پیشنهادها پیش از انتشار بررسی می‌شوند.")}</p>
  <form onSubmit={submit} className="event-submit-form">
   <div className="event-form-grid">
    <label>{label("Event title *","عنوان رویداد *")}<input name="title" required minLength={8} maxLength={240} placeholder={label("e.g. Advanced CAR-T Engineering Webinar","مثلاً وبینار مهندسی پیشرفته CAR-T")}/></label>
    <label>{label("Organizer *","برگزارکننده *")}<input name="organizer" required maxLength={200} placeholder={label("Society, university or company","انجمن، دانشگاه یا شرکت")}/></label>
    <label>{label("Contact email","ایمیل تماس")}<input name="email" type="email" maxLength={254} placeholder="events@example.org"/></label>
    <label>{label("Event format *","نوع برگزاری *")}<select name="format" required defaultValue="online"><option value="online">{label("Online","آنلاین")}</option><option value="hybrid">{label("Hybrid","ترکیبی")}</option><option value="in_person">{label("In person","حضوری")}</option></select></label>
    <label>{label("Start date & time *","تاریخ و ساعت شروع *")}<input name="startAt" type="datetime-local" required/></label>
    <label>{label("End date & time","تاریخ و ساعت پایان")}<input name="endAt" type="datetime-local"/></label>
    <label>{label("Time zone *","منطقه زمانی *")}<input name="timezone" required value={timezone} onChange={(event)=>setTimezone(event.target.value)} placeholder="Europe/Berlin"/></label>
    <label>{label("Country / region","کشور / منطقه")}<input name="country" maxLength={120}/></label>
    <label>{label("Venue (if applicable)","محل برگزاری (در صورت نیاز)")}<input name="venue" maxLength={240}/></label>
    <label>{label("Official event page *","صفحه رسمی رویداد *")}<input name="eventUrl" type="url" required placeholder="https://..."/></label>
    <label>{label("Registration page","صفحه ثبت‌نام")}<input name="registrationUrl" type="url" placeholder="https://..."/></label>
    <label>{label("Online meeting link (optional)","لینک اتاق آنلاین (اختیاری)")}<input name="meetingUrl" type="url" placeholder="https://..."/></label>
   </div>
   <fieldset className="event-modality-field"><legend>{label("Relevant modalities","حوزه‌های مرتبط")}</legend><div className="event-modality-list">{modalities.map(m=><label key={m}><input type="checkbox" name="modalities" value={m}/>{m}</label>)}</div></fieldset>
   <label className="event-description-label">{label("Description *","توضیحات *")}<textarea name="description" required minLength={30} maxLength={5000} rows={4} placeholder={label("Describe the scientific focus, target audience and key speakers.","موضوع علمی، مخاطبان و سخنرانان کلیدی را توضیح دهید.")}/></label>
   <label className="event-consent"><input type="checkbox" name="consent" required/> {label("I confirm that the information is accurate and consent to PCELL contacting me about this submission. Contact details remain private and are not published.","تأیید می‌کنم اطلاعات صحیح است و با تماس PCELL درباره این پیشنهاد موافقم. اطلاعات تماس خصوصی می‌ماند و منتشر نمی‌شود.")}</label>
   <label className="event-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"/></label>
   <div className="event-form-footer"><span>{label("Submissions are private until approved. Meeting links are not displayed before review.","اطلاعات ارسالی تا زمان تأیید خصوصی می‌ماند و لینک جلسه پیش از بررسی نمایش داده نمی‌شود.")}</span><button type="submit" disabled={busy}>{busy?label("Submitting…","در حال ارسال…"):label("Submit for review","ارسال برای بررسی")} ↗</button></div>
   {message&&<p role="status" className={error?"event-form-error":"event-form-success"}>{message}</p>}{emailFallback&&<p className="event-form-error">{label("You can keep this form open and prepare an email with the details instead. Nothing is sent until you review and send it in your email app.","می‌توانید فرم را باز نگه دارید و ایمیلی با همین اطلاعات آماده کنید. هیچ پیامی بدون بررسی و ارسال توسط خودتان فرستاده نمی‌شود.")} <a href={emailFallback}>{label("Prepare email fallback","آماده‌سازی ایمیل جایگزین")} ↗</a></p>}
  </form>
 </section>;
}
