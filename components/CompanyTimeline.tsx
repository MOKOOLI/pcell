import type { PipelineStudy } from "@/lib/intelligence";

type Props = { signals: PipelineStudy[]; lang: "fa" | "en" };

const labels: Record<string, [string, string]> = {
  clinical_trial: ["کارآزمایی بالینی", "Clinical trial"],
  regulatory: ["تحول مقرراتی", "Regulatory development"],
  company: ["به‌روزرسانی شرکت", "Company update"],
  news: ["خبر صنعتی", "Industry news"],
  literature: ["انتشار علمی", "Scientific publication"],
  patent: ["فعالیت پتنت", "Patent activity"],
};

export default function CompanyTimeline({ signals, lang }: Props) {
  const fa = lang === "fa";
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const dated = signals
    .filter((item) => item.published_at && !Number.isNaN(new Date(item.published_at).getTime()))
    .sort((a, b) => new Date(b.published_at!).getTime() - new Date(a.published_at!).getTime());
  const undated = signals.filter((item) => !item.published_at || Number.isNaN(new Date(item.published_at).getTime()));
  const visible = dated.slice(0, 60);
  const typeLabel = (value: string | null | undefined) =>
    value ? labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ") : fa ? "نوع ثبت‌نشده" : "Unclassified";

  return (
    <section className="intel-section pcell-company-timeline" aria-label={fa ? "خط زمانی شواهد شرکت" : "Company evidence timeline"}>
      <div className="intel-section-head">
        <div><p className="eyebrow">COMPANY EVENT TIMELINE</p><h2>{fa ? "خط زمانی تحولات مستند" : "Documented company timeline"}</h2></div>
        <span>{number.format(visible.length)} / {number.format(signals.length)} {fa ? "رکورد تاریخ‌دار نمایش داده‌شده" : "dated records shown"}</span>
      </div>
      <p className="intel-disclaimer">
        {fa
          ? "ترتیب رویدادها بر اساس تاریخ انتشار ثبت‌شده در منبع است، نه تاریخ قطعی وقوع رویداد. هر مورد فقط یک رکورد عمومی نمایه‌شده است و به‌تنهایی مالکیت، رابطه قراردادی یا نتیجه بالینی را اثبات نمی‌کند."
          : "Events are ordered by the publication date recorded in the source, not necessarily the date the event occurred. Each item is an indexed public record and does not by itself prove ownership, a contractual relationship or a clinical outcome."}
      </p>
      {visible.length === 0 ? (
        <div className="intel-empty">{fa ? "برای این شرکت رکورد تاریخ‌دار قابل نمایش نیست." : "No dated records are available for this company."}</div>
      ) : (
        <ol style={{ listStyle: "none", margin: "22px 0", padding: 0, borderInlineStart: "2px solid rgba(95,190,180,.32)" }}>
          {visible.map((item) => (
            <li key={item.id} style={{ position: "relative", padding: "0 18px 22px 18px", marginInlineStart: 2 }}>
              <span aria-hidden="true" style={{ position: "absolute", insetInlineStart: -7, top: 5, width: 12, height: 12, borderRadius: "50%", background: "#65c8b7", boxShadow: "0 0 0 4px rgba(101,200,183,.12)" }} />
              <article className="intel-record" style={{ margin: 0 }}>
                <div className="intel-record-meta">
                  <span>{typeLabel(item.source_type)}{item.trial_phase ? " · " + item.trial_phase : ""}</span>
                  <time dateTime={item.published_at!}>{fmt.format(new Date(item.published_at!))}</time>
                </div>
                <h3><a href={item.original_url} target="_blank" rel="noopener noreferrer">{item.title_en}</a></h3>
                {item.source_name && <p>{fa ? "ناشر/منبع: " : "Publisher/source: "}{item.source_name}</p>}
                {item.summary_en && <p>{item.summary_en.slice(0, 260)}{item.summary_en.length > 260 ? "…" : ""}</p>}
                {(item.evidence_field || item.evidence_value || item.link_confidence) && (
                  <p className="intel-disclaimer">
                    {fa ? "مبنای پیوند: " : "Link evidence: "}
                    {[item.evidence_field, item.evidence_value, item.link_confidence].filter(Boolean).join(" · ")}
                  </p>
                )}
                <a href={item.original_url} target="_blank" rel="noopener noreferrer">{fa ? "بازکردن رکورد منبع" : "Open source record"} ↗</a>
              </article>
            </li>
          ))}
        </ol>
      )}
      {undated.length > 0 && <p className="intel-disclaimer">
        {fa ? "رکوردهای فاقد تاریخ انتشار: " : "Records without a publication date: "}{number.format(undated.length)}. {fa ? "این موارد در خط زمانی تاریخ‌دار قرار نگرفته‌اند." : "These items are excluded from the dated timeline."}
      </p>}
      {dated.length > visible.length && <p className="intel-disclaimer">
        {fa ? "برای خوانایی، فقط ۶۰ رکورد تاریخ‌دار جدیدتر در این نما نمایش داده شده‌اند؛ فهرست کامل‌تر در بخش سوابق شرکت موجود است." : "For readability, only the 60 most recent dated records are shown here; the company evidence feed contains the broader record list."}
      </p>}
    </section>
  );
}
