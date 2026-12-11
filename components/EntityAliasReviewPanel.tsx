"use client";
import { useEffect, useState } from "react";

type Candidate = {
  id: number;
  left_entity_key: string;
  right_entity_key: string;
  left_name: string;
  right_name: string;
  match_key: string;
  matching_rule: string;
  created_at: string;
};
export default function EntityAliasReviewPanel({ lang }: { lang: "fa" | "en" }) {
  const fa = lang === "fa";
  const [items, setItems] = useState<Candidate[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/entity-aliases", { cache: "no-store" });
      if (!response.ok) throw new Error("Queue unavailable");
      const data = await response.json();
      setItems(data.items || []);
      setCanReview(Boolean(data.can_review));
    } catch {
      setError(fa ? "صف بررسی هویت شرکت‌ها در دسترس نیست." : "Could not load the entity review queue.");
    } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function decide(id: number, decision: "accepted" | "rejected") {
    setBusy(id); setError(""); setMessage("");
    try {
      const response = await fetch("/api/entity-aliases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, decision, note: notes[id] || "" })
      });
      if (response.status === 409) {
        await load();
        setMessage(fa
          ? "این پیشنهاد قبلاً بررسی شده یا دیگر در صف انتظار نیست؛ فهرست به‌روزرسانی شد."
          : "This candidate was already reviewed or is no longer pending; the queue has been refreshed.");
        return;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Review failed");
      }
      setMessage(fa ? "تصمیم ثبت شد؛ هیچ ادغام خودکاری انجام نشد." : "Decision saved; no automatic merge was performed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : (fa ? "ثبت تصمیم ناموفق بود." : "Could not save the decision."));
    } finally { setBusy(null); }
  }
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  return <section className="entity-review">
    <div className="entity-review-head">
      <div><span className="section-overline">PCELL / ENTITY RESOLUTION</span>
        <h2>{fa ? "بررسی تطبیق هویت شرکت‌ها" : "Organization identity review"}</h2>
        <p>{fa ? "این‌ها پیشنهادهای مبتنی بر شباهت دقیق نام پس از حذف پسوند حقوقی هستند؛ نه اثبات هویت یکسان." : "Candidates are exact name-core matches after terminal legal suffix removal, not proof of identical legal identity."}</p>
      </div>
      <button onClick={() => void load()} disabled={loading}>{fa ? "بروزرسانی" : "Refresh"}</button>
    </div>
    {error && <p role="alert" className="entity-review-error">{error}</p>}
    {message && <p role="status" className="entity-review-message">{message}</p>}
    {loading ? <p>{fa ? "در حال بارگذاری…" : "Loading…"}</p> :
      items.length === 0 ? <p>{fa ? "پیشنهاد در انتظار بررسی وجود ندارد." : "No pending identity candidates."}</p> :
      <div className="entity-review-list">{items.map(item => <article className="entity-review-card" key={item.id}>
        <div className="entity-review-names">
          <div><small>{fa ? "موجودیت اول" : "Entity A"}</small><strong>{item.left_name}</strong><code>{item.left_entity_key}</code></div>
          <div className="entity-review-vs">{fa ? "در برابر" : "VS"}</div>
          <div><small>{fa ? "موجودیت دوم" : "Entity B"}</small><strong>{item.right_name}</strong><code>{item.right_entity_key}</code></div>
        </div>
        <div className="entity-review-meta">
          <span>{fa ? "کلید تطبیق" : "Match key"}: <b>{item.match_key}</b></span>
          <span>{fa ? "قاعده" : "Rule"}: {item.matching_rule}</span>
          <time>{fmt.format(new Date(item.created_at))}</time>
        </div>
        <p className="entity-review-warning">{fa ? "تأیید فقط تصمیم بررسی را ثبت می‌کند و شناسه‌ها یا سوابق شرکت‌ها را ادغام نمی‌کند." : "Accepting records a review decision only; entity identifiers and records remain separate."}</p>
        {canReview ? <>
          <label className="entity-review-note">{fa ? "یادداشت بازبین (اختیاری)" : "Reviewer note (optional)"}
            <textarea value={notes[item.id] || ""} maxLength={1500} onChange={event => setNotes(old => ({ ...old, [item.id]: event.target.value }))} />
          </label>
          <div className="entity-review-actions">
            <button disabled={busy === item.id} onClick={() => void decide(item.id, "accepted")}>{fa ? "تأیید پیشنهاد" : "Accept candidate"}</button>
            <button className="entity-review-reject" disabled={busy === item.id} onClick={() => void decide(item.id, "rejected")}>{fa ? "رد پیشنهاد" : "Reject candidate"}</button>
          </div>
        </> : <p className="entity-review-readonly">{fa ? "دسترسی مشاهده دارید؛ تغییر وضعیت فقط برای مدیر مجاز است." : "Read-only access. Only administrators can decide candidate status."}</p>}
      </article>)}</div>}
    <style>{`
      .entity-review{margin:2rem 0}.entity-review-head{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem}.entity-review-head h2{font-size:1.45rem;margin:.5rem 0}.entity-review-head p,.entity-review-warning,.entity-review-readonly{color:var(--muted,#9aa8b8);line-height:1.7}.entity-review-head button,.entity-review-actions button{border:1px solid rgba(80,210,190,.35);background:rgba(20,160,145,.12);color:inherit;padding:.65rem 1rem;border-radius:10px;cursor:pointer}.entity-review-list{display:grid;gap:1rem;margin-top:1rem}.entity-review-card{padding:1.2rem;border:1px solid rgba(130,170,190,.2);border-radius:16px;background:rgba(8,24,38,.42)}.entity-review-names{display:grid;grid-template-columns:1fr auto 1fr;gap:1rem;align-items:center}.entity-review-names div{display:grid;gap:.45rem;min-width:0}.entity-review-names small,.entity-review-meta{color:var(--muted,#9aa8b8);font-size:.78rem}.entity-review-names strong{font-size:1.05rem}.entity-review-names code{font-size:.68rem;overflow-wrap:anywhere;color:#8bcfc7}.entity-review-vs{opacity:.6}.entity-review-meta{display:flex;flex-wrap:wrap;gap:.5rem 1.2rem;margin-top:1rem}.entity-review-warning{font-size:.82rem;border-inline-start:2px solid #d7a75c;padding-inline-start:.7rem}.entity-review-note{display:grid;gap:.4rem;font-size:.82rem}.entity-review-note textarea{width:100%;min-height:65px;padding:.65rem;border-radius:9px;border:1px solid rgba(130,170,190,.25);background:rgba(0,0,0,.18);color:inherit;font:inherit}.entity-review-actions{display:flex;gap:.6rem;margin-top:.8rem}.entity-review-actions .entity-review-reject{border-color:rgba(240,120,120,.35);background:rgba(180,50,50,.12)}.entity-review-error{color:#ff9b9b}.entity-review-message{color:#70d6bc}.entity-review-readonly{font-size:.82rem}@media(max-width:600px){.entity-review-head{flex-direction:column}.entity-review-names{grid-template-columns:1fr}.entity-review-vs{display:none}.entity-review-actions{flex-wrap:wrap}}
    `}</style>
  </section>;
}
