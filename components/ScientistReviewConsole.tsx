"use client";
import { useState } from "react";
import Link from "next/link";

type Scientist = {
  id: number;
  display_name: string;
  headline: string | null;
  institution: string | null;
  country: string | null;
  bio: string;
  expertise: string[] | null;
  orcid: string | null;
  website_url: string | null;
  scholar_url: string | null;
  linkedin_url: string | null;
  verification_status: "pending" | "verified" | "rejected";
  visibility: string;
  created_at: string;
};

export default function ScientistReviewConsole({ fa }: { fa: boolean }) {
  const [token, setToken] = useState("");
  const [items, setItems] = useState<Scientist[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const label = (en: string, faText: string) => fa ? faText : en;

  async function loadQueue() {
    if (!token.trim()) {
      setError(label("Enter the review token first.", "ابتدا رمز بررسی را وارد کنید."));
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/editorial/scientists", {
        headers: { Authorization: "Bearer " + token.trim() }, cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load scientist profiles.");
      setItems(data.profiles || []); setLoaded(true);
      setMessage(label("Scientist review queue refreshed.", "صف بررسی پژوهشگران به‌روزرسانی شد."));
    } catch (e) {
      setItems([]); setLoaded(false);
      setError(e instanceof Error ? e.message : label("Could not load queue.", "بارگذاری صف بررسی انجام نشد."));
    } finally { setBusy(false); }
  }

  async function decide(id: number, action: "approve" | "reject") {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/editorial/scientists", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.trim() },
        body: JSON.stringify({ id, action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Review action failed.");
      setItems(current => current.filter(item => item.id !== id));
      setMessage(action === "approve"
        ? label("Profile verified and made public.", "پروفایل تأیید و عمومی شد.")
        : label("Profile rejected and kept private.", "پروفایل رد شد و خصوصی باقی ماند."));
    } catch (e) {
      setError(e instanceof Error ? e.message : label("Review action failed.", "ثبت تصمیم انجام نشد."));
    } finally { setBusy(false); }
  }

  return <section className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"}>
    <header className="intel-header">
      <div>
        <p className="eyebrow">PCELL / SCIENTIST VERIFICATION</p>
        <h1>{label("Researcher identity review", "بررسی و تأیید هویت پژوهشگران")}</h1>
        <p className="intel-sub">{label(
          "Submitted profiles stay private until an authorized editor checks the identity, institutional affiliation, ORCID and public research evidence.",
          "پروفایل‌های ارسالی تا زمان بررسی هویت، وابستگی سازمانی، ORCID و شواهد پژوهشی توسط ویراستار مجاز خصوصی می‌مانند."
        )}</p>
      </div>
      <Link className="intel-lang" href={fa ? "/en/editorial/scientists" : "/fa/editorial/scientists"}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-record">
      <label style={{ display: "grid", gap: 8 }}>
        {label("Private review token", "رمز خصوصی بررسی")}
        <input type="password" autoComplete="off" value={token} onChange={e => {
          setToken(e.target.value); setItems([]); setLoaded(false); setMessage(""); setError("");
        }} placeholder="PCELL_SCIENTIST_REVIEW_TOKEN" />
      </label>
      <div className="event-review-actions">
        <button type="button" disabled={busy} onClick={loadQueue}>
          {busy ? label("Loading…", "در حال بارگذاری…") : label("Load review queue", "بارگذاری صف بررسی")}
        </button>
      </div>
      {message && <p className="event-form-success" role="status">{message}</p>}
      {error && <p className="event-form-error" role="alert">{error}</p>}
      <p className="intel-sub">{label("Profiles in queue: ", "تعداد پروفایل‌ها: ")}{items.length}</p>
    </section>
    {items.map(item => <article className="intel-record" key={item.id}>
      <p className="eyebrow">#{item.id} · {item.verification_status} · {item.visibility}</p>
      <h2>{item.display_name}</h2>
      <p>{[item.headline, item.institution, item.country].filter(Boolean).join(" · ")}</p>
      <p>{item.bio}</p>
      <p className="intel-sub">{(item.expertise || []).join(" · ")}</p>
      {item.orcid && <p className="intel-sub">ORCID: {item.orcid}</p>}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {item.website_url && <a href={item.website_url} target="_blank" rel="noopener noreferrer">{label("Website ↗", "وب‌سایت ↗")}</a>}
        {item.scholar_url && <a href={item.scholar_url} target="_blank" rel="noopener noreferrer">{label("Scholar profile ↗", "پروفایل پژوهشی ↗")}</a>}
        {item.linkedin_url && <a href={item.linkedin_url} target="_blank" rel="noopener noreferrer">{label("LinkedIn ↗", "لینکدین ↗")}</a>}
      </div>
      <p className="intel-sub">{label("Submitted: ", "تاریخ ارسال: ")}{new Date(item.created_at).toLocaleDateString(fa ? "fa-IR" : "en-US")}</p>
      {item.verification_status === "pending" && <div className="event-review-actions">
        <button type="button" disabled={busy} onClick={() => decide(item.id, "approve")}>{label("Verify & publish", "تأیید هویت و انتشار")}</button>
        <button type="button" className="event-reject" disabled={busy} onClick={() => decide(item.id, "reject")}>{label("Reject", "رد کردن")}</button>
      </div>}
    </article>)}
    {items.length === 0 && <p className="intel-empty">{loaded
      ? label("No profiles require review.", "پروفایلی در انتظار بررسی نیست.")
      : label("Load the queue to view private submissions.", "برای مشاهده درخواست‌های خصوصی، صف را بارگذاری کنید.")}</p>}
  </section>;
}
