"use client";

import { FormEvent, useEffect, useState } from "react";

type Lang = "fa" | "en";
type Campaign = {
  id: number;
  internal_title: string;
  language: Lang;
  subject: string;
  preheader: string;
  body_text: string;
  audience_interests: string[];
  status: "draft" | "approved" | "archived";
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  audience_size: number;
};
const topics = ["CAR-T", "TCR-T", "TIL", "NK", "MSC", "iPSC", "HSC", "Treg", "Manufacturing", "Clinical trials", "Regulatory"];
const emptyDraft = {
  internalTitle: "",
  language: "en" as Lang,
  subject: "",
  preheader: "",
  bodyText: "",
  audienceInterests: [] as string[],
};

export default function NewsletterCampaignStudio({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  const [draft, setDraft] = useState({ ...emptyDraft, language: lang });
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/newsletter/campaigns", { cache: "no-store" });
      if (!response.ok) throw new Error("Campaign workspace unavailable");
      const result = await response.json();
      setCampaigns(Array.isArray(result.campaigns) ? result.campaigns : []);
    } catch {
      setError(fa ? "دریافت کمپین‌ها ممکن نشد. دسترسی تحریریه و دیتابیس را بررسی کنید." : "Could not load campaigns. Check editorial access and database configuration.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  function update<K extends keyof typeof emptyDraft>(key: K, value: (typeof emptyDraft)[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  function edit(item: Campaign) {
    setEditingId(item.id);
    setDraft({
      internalTitle: item.internal_title,
      language: item.language,
      subject: item.subject,
      preheader: item.preheader,
      bodyText: item.body_text,
      audienceInterests: item.audience_interests || [],
    });
    setNotice("");
    setError("");
  }
  function reset() {
    setEditingId(null);
    setDraft({ ...emptyDraft, language: lang });
    setNotice("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/newsletter/campaigns", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...draft } : draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Save failed");
      setEditingId(null);
      setDraft({ ...emptyDraft, language: lang });
      await load();
      setNotice(fa ? "پیش‌نویس ذخیره شد؛ هنوز هیچ ایمیلی ارسال نشده است." : "Draft saved. No email has been sent.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (fa ? "ذخیره انجام نشد." : "Could not save the draft."));
    } finally {
      setSaving(false);
    }
  }
  async function approve(id: number) {
    const confirmed = window.confirm(fa
      ? "این پیش‌نویس برای مرحله نهایی آماده علامت‌گذاری شود؟ هیچ ایمیلی ارسال نمی‌شود."
      : "Mark this draft as editorially approved? This will not send any email.");
    if (!confirmed) return;
    setApprovingId(id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/newsletter/campaigns", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "approve" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Approval failed");
      await load();
      setNotice(fa ? "پیش‌نویس تأیید شد؛ ارسال همچنان غیرفعال است." : "Draft approved. Sending remains disabled.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (fa ? "تأیید انجام نشد." : "Could not approve the draft."));
    } finally {
      setApprovingId(null);
    }
  }
  const dateFormat = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" });

  return <section className="campaign-studio">
    <header className="campaign-toolbar">
      <div><span className="section-overline">PCELL / NEWSLETTER OPERATIONS</span>
        <h2>{fa ? "استودیوی آماده‌سازی خبرنامه" : "Newsletter campaign studio"}</h2>
        <p>{fa ? "پیش‌نویس بسازید، مخاطب را بر اساس علاقه‌مندی‌های ثبت‌شده تخمین بزنید و برای بازبینی تحریریه آماده کنید." : "Create drafts, estimate the opted-in audience by declared interests, and prepare content for editorial review."}</p>
      </div>
      <span className="campaign-sending-lock">{fa ? "ارسال ایمیل غیرفعال" : "Sending disabled"}</span>
    </header>

    <div className="campaign-layout">
      <form className="campaign-editor" onSubmit={save}>
        <div className="campaign-editor-heading">
          <h3>{editingId ? (fa ? "ویرایش پیش‌نویس" : "Edit draft") : (fa ? "پیش‌نویس جدید" : "New campaign draft")}</h3>
          {editingId && <button type="button" className="campaign-text-button" onClick={reset}>{fa ? "انصراف از ویرایش" : "Cancel editing"}</button>}
        </div>
        <label>{fa ? "عنوان داخلی" : "Internal title"}
          <input required minLength={3} maxLength={120} value={draft.internalTitle} onChange={(e) => update("internalTitle", e.target.value)} placeholder={fa ? "مرور هفتگی CAR-T" : "Weekly CAR-T intelligence"} />
        </label>
        <label>{fa ? "زبان محتوا" : "Content language"}
          <select value={draft.language} onChange={(e) => update("language", e.target.value as Lang)}>
            <option value="en">English</option><option value="fa">فارسی</option>
          </select>
        </label>
        <label>{fa ? "موضوع ایمیل" : "Email subject"}
          <input required minLength={3} maxLength={150} value={draft.subject} onChange={(e) => update("subject", e.target.value)} />
        </label>
        <label>{fa ? "پیش‌نمایش کوتاه" : "Preheader"}
          <input maxLength={180} value={draft.preheader} onChange={(e) => update("preheader", e.target.value)} />
        </label>
        <label>{fa ? "متن خبرنامه" : "Newsletter body"}
          <textarea required minLength={20} maxLength={12000} rows={9} value={draft.bodyText} onChange={(e) => update("bodyText", e.target.value)} placeholder={fa ? "خلاصه‌ها و پیوند منابع اصلی را اینجا وارد کنید..." : "Write the editorial briefing and include source URLs..."} />
        </label>
        <fieldset className="campaign-topics">
          <legend>{fa ? "مخاطبان بر اساس علاقه‌مندی (اختیاری)" : "Audience interests (optional)"}</legend>
          <p>{fa ? "بدون انتخاب، همه مشترکان فعال و تأییدشده در شمارش مخاطب لحاظ می‌شوند." : "If none are selected, all active, confirmed subscribers are included in the estimate."}</p>
          <div>{topics.map((topic) => <label key={topic}>
            <input type="checkbox" checked={draft.audienceInterests.includes(topic)}
              onChange={(e) => update("audienceInterests", e.target.checked
                ? [...draft.audienceInterests, topic]
                : draft.audienceInterests.filter((value) => value !== topic))} />
            {topic}
          </label>)}</div>
        </fieldset>
        <button className="campaign-primary" type="submit" disabled={saving}>{saving ? (fa ? "در حال ذخیره..." : "Saving...") : (editingId ? (fa ? "ذخیره تغییرات" : "Save changes") : (fa ? "ذخیره پیش‌نویس" : "Save draft"))}</button>
      </form>

      <div className="campaign-list-panel">
        <div className="campaign-list-heading"><h3>{fa ? "پیش‌نویس‌ها و کمپین‌ها" : "Drafts and campaigns"}</h3><button type="button" onClick={() => void load()} disabled={loading}>{fa ? "بروزرسانی" : "Refresh"}</button></div>
        {loading ? <p>{fa ? "در حال دریافت..." : "Loading..."}</p> : campaigns.length === 0
          ? <p className="campaign-empty">{fa ? "هنوز پیش‌نویسی ساخته نشده است." : "No campaign drafts yet."}</p>
          : <div className="campaign-list">{campaigns.map((item) => <article className="campaign-card" key={item.id}>
            <div className="campaign-card-top"><span className={item.status === "approved" ? "campaign-approved" : "campaign-draft"}>{item.status === "approved" ? (fa ? "تأییدشده" : "Approved") : (fa ? "پیش‌نویس" : "Draft")}</span><span>{item.language.toUpperCase()}</span></div>
            <h4>{item.internal_title}</h4><p className="campaign-subject">{item.subject}</p>
            {item.preheader && <p>{item.preheader}</p>}
            <div className="campaign-audience"><strong>{Number(item.audience_size).toLocaleString(fa ? "fa-IR" : "en-US")}</strong><span>{fa ? "مشترک فعالِ منطبق" : "matching active subscribers"}</span></div>
            <time>{dateFormat.format(new Date(item.updated_at))}</time>
            {item.status === "draft" && <div className="campaign-card-actions">
              <button type="button" onClick={() => edit(item)}>{fa ? "ویرایش" : "Edit"}</button>
              <button type="button" disabled={approvingId === item.id} onClick={() => void approve(item.id)}>{approvingId === item.id ? (fa ? "در حال تأیید..." : "Approving...") : (fa ? "تأیید تحریریه" : "Approve draft")}</button>
            </div>}
            <details><summary>{fa ? "پیش‌نمایش متن" : "Preview text"}</summary><pre>{item.body_text}</pre></details>
          </article>)}</div>}
      </div>
    </div>
    {(error || notice) && <p className={error ? "campaign-error" : "campaign-notice"} role={error ? "alert" : "status"}>{error || notice}</p>}
    <p className="campaign-guardrail">{fa ? "این نسخه فقط پیش‌نویس‌سازی، تخمین تجمیعی مخاطب و تأیید تحریریه را پشتیبانی می‌کند. هیچ مسیر ارسال گروهی یا مشاهده ایمیل مشترکان در این استودیو وجود ندارد." : "This release supports draft creation, aggregate audience estimates and editorial approval only. It has no bulk-send action and does not expose subscriber email addresses."}</p>
  </section>;
}
