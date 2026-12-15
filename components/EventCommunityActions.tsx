"use client";

import { FormEvent, useState } from "react";

type Props = { eventId: number; fa: boolean };
type Question = { id: number; display_name: string | null; question: string; answer: string | null; answered_at: string | null };

export default function EventCommunityActions({ eventId, fa }: Props) {
  const [mode,setMode] = useState<"register"|"question"|null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [questions,setQuestions] = useState<Question[]>([]);
  const [loaded,setLoaded] = useState(false);

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`/api/events/${eventId}/registrations`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({
        fullName:form.get("fullName"), email:form.get("email"), institution:form.get("institution"), country:form.get("country"), consent:form.get("consent")==="on", website:form.get("website")
      })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Registration failed.");
      setMessage(data.status==="waitlisted" ? (fa ? "ظرفیت تکمیل است؛ در فهرست انتظار قرار گرفتید." : "Capacity is full; you have been added to the waitlist.") : (fa ? "ثبت‌نام شما انجام شد." : "Your registration is confirmed."));
      formElement.reset();
    } catch(e) { setError(e instanceof Error ? e.message : "Registration failed."); }
    finally { setBusy(false); }
  }

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`/api/events/${eventId}/questions`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({
        displayName:form.get("displayName"), question:form.get("question"), anonymous:form.get("anonymous")==="on", website:form.get("website")
      })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Question submission failed.");
      setMessage(fa ? "پرسش برای بررسی و انتشار ارسال شد." : "Your question was submitted for moderation.");
      formElement.reset();
    } catch(e) { setError(e instanceof Error ? e.message : "Question submission failed."); }
    finally { setBusy(false); }
  }

  async function loadQuestions() {
    setMode(mode==="question" ? null : "question");
    if (loaded) return;
    try {
      const response = await fetch(`/api/events/${eventId}/questions`, { cache:"no-store" });
      const data = await response.json();
      if (response.ok) setQuestions(data.questions || []);
    } finally { setLoaded(true); }
  }

  return <section className="event-community-actions">
    <div className="event-community-buttons">
      <button type="button" onClick={()=>{setMode(mode==="register"?null:"register");setError("");setMessage("");}}>{fa ? "ثبت‌نام در رویداد" : "Register for event"}</button>
      <button type="button" className="event-secondary" onClick={loadQuestions}>{fa ? "پرسش‌وپاسخ علمی" : "Scientific Q&A"}</button>
    </div>
    {mode==="register" && <form className="event-inline-form" onSubmit={submitRegistration}>
      <div className="event-form-grid">
        <label>{fa ? "نام و نام خانوادگی" : "Full name"}<input name="fullName" required minLength={2} maxLength={160}/></label>
        <label>{fa ? "ایمیل" : "Email"}<input name="email" type="email" required maxLength={254}/></label>
        <label>{fa ? "دانشگاه / سازمان" : "Institution"}<input name="institution" maxLength={200}/></label>
        <label>{fa ? "کشور" : "Country"}<input name="country" maxLength={120}/></label>
      </div>
      <label className="event-consent"><input type="checkbox" name="consent" required/><span>{fa ? "با پردازش اطلاعات ثبت‌نام برای مدیریت همین رویداد موافقم." : "I consent to processing my registration details for this event."}</span></label>
      <label className="event-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
      <button disabled={busy}>{busy ? (fa?"در حال ارسال…":"Submitting…") : (fa?"ارسال ثبت‌نام":"Submit registration")}</button>
    </form>}
    {mode==="question" && <div className="event-inline-form">
      <form onSubmit={submitQuestion}>
        <label>{fa ? "نام نمایشی (اختیاری)" : "Display name (optional)"}<input name="displayName" maxLength={120}/></label>
        <label className="event-description-label">{fa ? "پرسش علمی" : "Scientific question"}<textarea name="question" required minLength={10} maxLength={2000} rows={3}/></label>
        <label className="event-consent"><input type="checkbox" name="anonymous"/><span>{fa ? "پرسش به‌صورت ناشناس نمایش داده شود." : "Display my question anonymously."}</span></label>
        <label className="event-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
        <button disabled={busy}>{busy ? (fa?"در حال ارسال…":"Submitting…") : (fa?"ارسال برای بررسی":"Submit for review")}</button>
      </form>
      <div className="event-public-questions">
        <strong>{fa ? "پرسش‌های منتشرشده" : "Published questions"}</strong>
        {questions.length ? questions.map(q=><article key={q.id}><p>{q.question}</p><small>{q.display_name || (fa?"ناشناس":"Anonymous")}</small>{q.answer && <blockquote>{q.answer}</blockquote>}</article>) : <p>{fa ? "هنوز پرسش تأییدشده‌ای منتشر نشده است." : "No approved questions yet."}</p>}
      </div>
    </div>}
    {message && <p className="event-form-success" role="status">{message}</p>}
    {error && <p className="event-form-error" role="alert">{error}</p>}
  </section>;
}
