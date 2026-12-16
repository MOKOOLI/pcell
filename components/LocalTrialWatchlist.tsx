"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type TrialChange = {
  id: number;
  nct_id: string;
  title: string;
  source_url: string;
  change_type: string;
  previous_data: Record<string, unknown>;
  current_data: Record<string, unknown>;
  detected_at: string;
};

const STORAGE_KEY = "pcell.trial-watchlist.v1";

export default function LocalTrialWatchlist({ events, fa }: { events: TrialChange[]; fa: boolean }) {
  const [terms, setTerms] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      if (Array.isArray(parsed)) {
        setTerms(parsed.filter((value): value is string => typeof value === "string").slice(0, 30));
      }
    } catch {
      setTerms([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(terms));
    } catch {
      // The watchlist remains usable for this page session when storage is unavailable.
    }
  }, [ready, terms]);

  const filtered = useMemo(() => {
    if (!terms.length) return events;
    return events.filter((event) => {
      const searchable = [
        event.nct_id,
        event.title,
        event.change_type,
        JSON.stringify(event.previous_data ?? {}),
        JSON.stringify(event.current_data ?? {}),
      ].join(" ").toLocaleLowerCase();
      return terms.some((term) => searchable.includes(term.toLocaleLowerCase()));
    });
  }, [events, terms]);

  function addTerm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!value) return;
    if (!terms.some((term) => term.toLocaleLowerCase() === value.toLocaleLowerCase())) {
      setTerms((current) => [...current, value].slice(0, 30));
    }
    setDraft("");
  }

  return <>
    <section className="intel-record" aria-label={fa ? "فهرست پیگیری محلی" : "Local watchlist"} style={{ marginTop: 18 }}>
      <div className="intel-record-meta"><b>{fa ? "فهرست پیگیری شخصی" : "Personal watchlist"}</b><span>{fa ? "ذخیره‌شده فقط در همین مرورگر" : "Saved in this browser only"}</span></div>
      <form onSubmit={addTerm} style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 12 }}>
        <label htmlFor="pcell-watch-term" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{fa ? "کلیدواژه پیگیری" : "Watchlist keyword"}</label>
        <input id="pcell-watch-term" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={80}
          placeholder={fa ? "مثلاً CD19، CAR-T، نام شرکت یا NCT..." : "e.g. CD19, CAR-T, company or NCT..."}
          style={{ flex: "1 1 260px", minWidth: 0, padding: "11px 13px", border: "1px solid var(--bd)", borderRadius: 10, background: "var(--card)", color: "var(--fg)" }} />
        <button type="submit" style={{ padding: "10px 18px", border: 0, borderRadius: 10, background: "var(--ac)", color: "#fff", cursor: "pointer", fontWeight: 700 }}>{fa ? "افزودن به پیگیری" : "Add to watchlist"}</button>
      </form>
      {terms.length > 0 ? <div className="pipeline-meta" style={{ marginTop: 12 }}>
        {terms.map((term) => <button key={term} type="button" onClick={() => setTerms((current) => current.filter((value) => value !== term))}
          title={fa ? "حذف از فهرست پیگیری" : "Remove from watchlist"}
          style={{ border: "1px solid var(--bd)", borderRadius: 99, padding: "5px 10px", background: "var(--card)", color: "var(--fg)", cursor: "pointer" }}>{term} ×</button>)}
        <button type="button" onClick={() => setTerms([])} style={{ border: 0, background: "transparent", color: "var(--mut)", cursor: "pointer" }}>{fa ? "پاک‌کردن فهرست" : "Clear watchlist"}</button>
      </div> : <p className="feed-source" style={{ marginTop: 10 }}>{fa ? "کلیدواژه اضافه کنید تا تغییرات مرتبط در همین صفحه فیلتر شوند." : "Add keywords to filter matching changes on this page."}</p>}
      <p className="intel-disclaimer">{fa
        ? "این فهرست به حساب کاربری یا سرور ارسال نمی‌شود و فقط در حافظه همین مرورگر ذخیره می‌شود؛ اعلان ایمیلی یا پوش نوتیفیکیشن فعال نیست."
        : "This list is not sent to an account or server and is stored only in this browser. Email and push notifications are not enabled."}</p>
    </section>
    <div className="intel-section-head"><div><p className="eyebrow">CHANGE HISTORY</p><h2>{fa ? "رویدادهای پایش" : "Observed changes"}</h2></div><span>{filtered.length} / {events.length}</span></div>
    {filtered.length === 0 ? <div className="intel-empty">{events.length === 0
      ? (fa ? "هنوز تغییری پس از شروع پایش ثبت نشده است. اولین اجرای پایش فقط وضعیت پایه را ثبت می‌کند؛ تغییرات در اجراهای بعدی ظاهر می‌شوند." : "No changes have been observed since monitoring started. The first run creates baseline snapshots; changes appear after subsequent collection runs.")
      : (fa ? "هیچ رویدادی با کلیدواژه‌های فهرست پیگیری مطابقت ندارد." : "No events match the current watchlist keywords.")}</div>
      : filtered.map((event) => <article className="intel-record" key={event.id}>
        <div className="intel-record-meta"><span>{event.nct_id} · {event.change_type}</span><time>{new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.detected_at))}</time></div>
        <h3><a href={event.source_url} target="_blank" rel="noopener noreferrer">{event.title}</a></h3>
        <div className="phase-strip">{Object.keys(event.current_data || {}).filter((key) => (event.previous_data || {})[key] !== (event.current_data || {})[key]).map((key) =>
          <div key={key}><b>↻</b><span>{key}: {String((event.previous_data || {})[key] ?? "—")} → {String((event.current_data || {})[key] ?? "—")}</span></div>)}</div>
      </article>)}
  </>;
}
