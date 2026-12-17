"use client";
import { FormEvent, useState } from "react";

export default function OpportunitySubmissionForm({fa,defaultType="job",defaultOrganization=""}:{fa:boolean;defaultType?:string;defaultOrganization?:string}) {
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false);
 const label=(en:string,faText:string)=>fa?faText:en;
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(busy)return;
  const form=event.currentTarget, data=new FormData(form); setBusy(true);setMessage("");setError(false);
  const modalities=String(data.get("modalities")||"").split(",").map(x=>x.trim()).filter(Boolean);
  try {
   const response=await fetch("/api/opportunities",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    type:data.get("type"),title:data.get("title"),titleFa:data.get("titleFa"),summary:data.get("summary"),summaryFa:data.get("summaryFa"),
    modalities,organization:data.get("organization"),country:data.get("country"),remote:data.get("remote")==="on",
    projectStage:data.get("projectStage"),fundingAmount:data.get("fundingAmount"),fundingCurrency:data.get("fundingCurrency"),
    deadline:data.get("deadline")?new Date(String(data.get("deadline"))+"T23:59:00Z").toISOString():null,
    sourceUrl:data.get("sourceUrl"),applicationUrl:data.get("applicationUrl"),contactEmail:data.get("contactEmail"),
    submitterName:data.get("submitterName"),submitterEmail:data.get("submitterEmail"),consent:data.get("consent")==="on",websiteTrap:data.get("websiteTrap")
   })});
   const result=await response.json();if(!response.ok)throw new Error(result.error||"Submission failed.");
   setMessage(label("Submitted for editorial review. It will appear publicly only after verification.","پیشنهاد شما برای بررسی تحریریه ثبت شد و فقط پس از راستی‌آزمایی منتشر می‌شود."));form.reset();
  } catch(e) {setError(true);setMessage(e instanceof Error?e.message:label("Could not submit the opportunity.","ثبت پیشنهاد انجام نشد."));}
  finally{setBusy(false);}
 }
 return <section className="intel-record event-submit-panel" id="submit-opportunity" style={{marginTop:28}}>
  <p className="eyebrow">CONTRIBUTE TO THE CGT ECOSYSTEM</p>
  <h2>{label("Submit a CGT opportunity or investment-ready project","ثبت فرصت تخصصی یا طرح آماده جذب سرمایه در حوزه CGT")}</h2>
  <p className="intel-sub">{label("Universities, hospitals, research groups, companies, investors and applicants can submit opportunities. PCELL checks relevance and provenance before publication. Do not submit confidential or patient-identifiable information.","دانشگاه‌ها، بیمارستان‌ها، گروه‌های پژوهشی، شرکت‌ها، سرمایه‌گذاران و متقاضیان می‌توانند فرصت ثبت کنند. ارتباط با سلول‌درمانی یا ژن‌درمانی و منبع اطلاعات پیش از انتشار بررسی می‌شود. اطلاعات محرمانه یا قابل‌شناسایی بیماران را ارسال نکنید.")}</p>
  <form onSubmit={submit} className="event-submit-form">
   <div className="event-form-grid">
    <label>{label("Opportunity type *","نوع فرصت *")}<select name="type" required defaultValue={defaultType}>
     <option value="job">{label("Job / industry role","شغل / موقعیت صنعتی")}</option>
     <option value="internship">{label("Internship","کارآموزی")}</option>
     <option value="phd">PhD / {label("Doctoral position","موقعیت دکتری")}</option>
     <option value="postdoc">Postdoctoral / {label("پسادکتری","موقعیت پسادکتری")}</option>
     <option value="scholarship">{label("Scholarship / fellowship","بورسیه / فلوشیپ")}</option>
     <option value="grant">{label("Grant / research funding","گرنت / حمایت پژوهشی")}</option>
     <option value="investment_project">{label("Investment-ready project","طرح آماده جذب سرمایه")}</option>
     <option value="partnership">{label("Industry / institutional partnership","همکاری صنعتی / سازمانی")}</option>
     <option value="collaboration">{label("Research collaboration","همکاری پژوهشی")}</option>
     <option value="training">{label("Training / workshop","دوره / کارگاه تخصصی")}</option>
    </select></label>
    <label>{label("Opportunity title *","عنوان فرصت *")}<input name="title" required minLength={8} maxLength={240} placeholder="CAR-T process development scientist"/></label>
    <label>{label("Organization / institution","شرکت / مرکز / دانشگاه")}<input name="organization" maxLength={200} defaultValue={defaultOrganization}/></label>
    <label>{label("Country / location","کشور / محل")}<input name="country" maxLength={120}/></label>
    <label>{label("CGT modality tags * (comma-separated)","فناوری مرتبط * (با کاما جدا شود)")}<input name="modalities" required placeholder="CAR-T, AAV, lentiviral vector, MSC"/></label>
    <label>{label("Project stage (for investment proposals)","مرحله طرح (برای پیشنهاد سرمایه‌گذاری)")}<select name="projectStage" defaultValue=""><option value="">{label("Not applicable","نامشخص")}</option><option>Discovery</option><option>Preclinical</option><option>IND-enabling</option><option>Clinical phase I</option><option>Clinical phase II</option><option>Clinical phase III</option><option>Manufacturing scale-up</option><option>Commercial</option></select></label>
    <label>{label("Funding target (optional)","مبلغ سرمایه موردنیاز (اختیاری)")}<input name="fundingAmount" type="number" min="0" step="any" placeholder="e.g. 500000"/></label>
    <label>{label("Currency","واحد پول")}<select name="fundingCurrency" defaultValue="USD"><option>USD</option><option>EUR</option><option>GBP</option><option>CHF</option><option>IRR</option></select></label>
    <label>{label("Application / response deadline","مهلت درخواست / پاسخ")}<input name="deadline" type="date"/></label>
    <label>{label("Source / project website (HTTPS)","وب‌سایت / منبع رسمی (HTTPS)")}<input name="sourceUrl" type="url" placeholder="https://"/></label>
    <label>{label("Application / project contact page (HTTPS)","صفحه درخواست / تماس (HTTPS)")}<input name="applicationUrl" type="url" placeholder="https://"/></label>
    <label>{label("Public contact email (optional)","ایمیل تماس عمومی (اختیاری)")}<input name="contactEmail" type="email" maxLength={254}/></label>
    <label>{label("Your name *","نام ارسال‌کننده *")}<input name="submitterName" required minLength={2} maxLength={160}/></label>
    <label>{label("Your email * (private)","ایمیل شما * (خصوصی)")}<input name="submitterEmail" type="email" required maxLength={254}/></label>
   </div>
   <label>{label("Description and explicit CGT relevance *","شرح فرصت و ارتباط دقیق با سلول‌درمانی یا ژن‌درمانی *")}<textarea name="summary" required minLength={30} maxLength={5000} rows={5} placeholder="Describe the modality, role or project, eligibility and evidence of CGT relevance."/></label>
   <label>{label("Persian title (optional)","عنوان فارسی (اختیاری)")}<input name="titleFa" maxLength={240}/></label>
   <label>{label("Persian summary (optional)","شرح فارسی (اختیاری)")}<textarea name="summaryFa" maxLength={5000} rows={3}/></label>
   <label style={{display:"flex",alignItems:"center",gap:10}}><input name="remote" type="checkbox"/>{label("Remote / international applications accepted","امکان همکاری دورکار / درخواست بین‌المللی")}</label>
   <label style={{display:"flex",alignItems:"flex-start",gap:10}}><input name="consent" type="checkbox" required/>{label("I confirm that I may share this information and agree to editorial review. My submitter email will not be published.","تأیید می‌کنم مجاز به اشتراک‌گذاری این اطلاعات هستم و با بررسی تحریریه موافقم. ایمیل ارسال‌کننده منتشر نمی‌شود.")}</label>
   <input name="websiteTrap" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1}}/>
   <div className="event-form-footer"><button type="submit" disabled={busy}>{busy?label("Submitting…","در حال ثبت…"):label("Submit for review","ارسال برای بررسی")}</button><span>{label("Submissions are private until an editor approves them.","پیشنهادها تا زمان تأیید تحریریه خصوصی می‌مانند.")}</span></div>
   {message&&<p className={error?"event-form-error":"event-form-success"} role="status">{message}</p>}
  </form>
 </section>;
}
