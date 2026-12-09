"use client";

import { FormEvent, useState } from "react";

type Lang = "fa" | "en";
const topics = ["CAR-T", "TCR-T", "TIL", "NK", "MSC", "iPSC", "HSC", "Treg", "Manufacturing", "Clinical trials", "Regulatory"];

export function NewsletterSignup({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  const [email, setEmail] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, interests, consent, lang }),
      });
      const result = await response.json();
      setMessage(result.message || (fa ? "درخواست ثبت شد." : "Request received."));
      if (response.ok) { setEmail(""); setInterests([]); setConsent(false); }
    } catch {
      setMessage(fa ? "ارتباط برقرار نشد؛ دوباره تلاش کنید." : "Connection failed. Please try again.");
    } finally { setBusy(false); }
  }
  return <form className="newsletter-form" onSubmit={submit}>
    <label className="newsletter-email-label" htmlFor="pcell-newsletter-email">{fa ? "ایمیل شما" : "Your email address"}</label>
    <div className="newsletter-email-row">
      <input id="pcell-newsletter-email" type="email" required maxLength={254} autoComplete="email"
        placeholder={fa ? "name@example.com" : "name@example.com"} value={email}
        onChange={(event) => setEmail(event.target.value)} />
      <button type="submit" disabled={busy || !consent}>{busy ? (fa ? "در حال ثبت..." : "Submitting...") : (fa ? "درخواست عضویت" : "Request access")}</button>
    </div>
    <fieldset className="newsletter-topics">
      <legend>{fa ? "حوزه‌های موردعلاقه (اختیاری)" : "Topics of interest (optional)"}</legend>
      <div>{topics.map((topic) => <label key={topic}><input type="checkbox" checked={interests.includes(topic)}
        onChange={(event) => setInterests((current) => event.target.checked ? [...current, topic] : current.filter((item) => item !== topic))} />{topic}</label>)}</div>
    </fieldset>
    <label className="newsletter-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
      <span>{fa ? "با دریافت خبرنامه تخصصی PCELL موافقم. عضویت پس از تأیید ایمیل فعال می‌شود و هر زمان می‌توانم لغو کنم." : "I agree to receive the PCELL specialist newsletter. Subscription activates only after email confirmation, and I can unsubscribe at any time."}</span>
    </label>
    <p className="newsletter-privacy">{fa ? "ایمیل شما به اسپانسرها فروخته یا ارائه نمی‌شود. فقط مشترکان تأییدشده خبرنامه دریافت می‌کنند." : "Your email is never sold or shared with sponsors. Only confirmed subscribers receive the newsletter."}</p>
    {message && <p className="newsletter-feedback" role="status" aria-live="polite">{message}</p>}
  </form>;
}

export function NewsletterUnsubscribe({ lang, token }: { lang: Lang; token: string }) {
  const fa = lang === "fa";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function unsubscribe() {
    setBusy(true);
    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      setMessage(result.message || (fa ? "درخواست انجام شد." : "Request processed."));
    } catch { setMessage(fa ? "خطا در ارتباط؛ دوباره تلاش کنید." : "Connection error. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="newsletter-unsubscribe">
    <p>{fa ? "برای لغو دریافت خبرنامه، دکمه زیر را انتخاب کنید." : "Select below to stop receiving the PCELL newsletter."}</p>
    <button type="button" onClick={unsubscribe} disabled={busy || !token}>{busy ? (fa ? "در حال انجام..." : "Processing...") : (fa ? "لغو عضویت" : "Unsubscribe")}</button>
    {message && <p role="status">{message}</p>}
  </div>;
}

export function NewsletterConfirm({ lang, token }: { lang: Lang; token: string }) {
  const fa = lang === "fa";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function confirm() {
    setBusy(true);
    try {
      const response = await fetch("/api/newsletter/confirm", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      setMessage(result.message || (fa ? "درخواست انجام شد." : "Request processed."));
    } catch { setMessage(fa ? "خطا در ارتباط؛ دوباره تلاش کنید." : "Connection error. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="newsletter-unsubscribe">
    <p>{fa ? "برای فعال‌سازی عضویت، تأیید نهایی را انجام دهید." : "Confirm below to activate your newsletter subscription."}</p>
    <button type="button" onClick={confirm} disabled={busy || !token}>{busy ? (fa ? "در حال تأیید..." : "Confirming...") : (fa ? "تأیید عضویت" : "Confirm subscription")}</button>
    {message && <p role="status">{message}</p>}
  </div>;
}
