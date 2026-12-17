import type { PipelineStudy } from "@/lib/intelligence";
import { classifyCompanyMilestone } from "@/lib/company-intelligence-utils.mjs";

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
  const isValidDate = (value: string | null | undefined) =>
    Boolean(value && !Number.isNaN(new Date(value).getTime()));
  const dated = signals
    .filter((item) => isValidDate(item.published_at))
    .sort((a, b) => new Date(b.published_at!).getTime() - new Date(a.published_at!).getTime());
  const undated = signals.filter((item) => !isValidDate(item.published_at));
  const visible = dated.slice(0, 60);
  const typeLabel = (value: string | null | undefined) =>
    value ? labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ") : fa ? "نوع ثبت‌نشده" : "Unclassified";
  const typeCounts = Object.entries(
    signals.reduce<Record<string, number>>((counts, item) => {
      const key = item.source_type || "unclassified";
      counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const hasText = (value: unknown) => typeof value === "string" && Boolean(value.trim());
  const sourceNamed = signals.filter((item) => hasText(item.source_name)).length;
  const sourceLinked = signals.filter((item) => hasText(item.original_url)).length;
  const latest = dated[0]?.published_at;
  const coverage = {
    publicationDate: dated.length,
    namedSource: sourceNamed,
    sourceUrl: sourceLinked,
    sourceType: signals.filter((item) => hasText(item.source_type)).length,
    summary: signals.filter((item) => hasText(item.summary_en)).length,
    knownEvidenceTier: signals.filter((item) => classifyCompanyMilestone(item).evidenceTier !== "unknown").length,
    explicitEventTag: signals.filter((item) => classifyCompanyMilestone(item).explicitEventTag).length,
  };
  const coverageMetrics: [string, number][] = [
    [fa ? "تاریخ انتشار معتبر" : "Valid publication date", coverage.publicationDate],
    [fa ? "نام ناشر/منبع" : "Named publisher/source", coverage.namedSource],
    [fa ? "پیوند به رکورد منبع" : "Source record URL", coverage.sourceUrl],
    [fa ? "نوع رکورد" : "Record type", coverage.sourceType],
    [fa ? "خلاصه قابل نمایش" : "Readable summary", coverage.summary],
    [fa ? "رده‌بندی منشأ شواهد" : "Evidence-tier metadata", coverage.knownEvidenceTier],
    [fa ? "برچسب صریح رویداد" : "Explicit event tag", coverage.explicitEventTag],
  ];
  const coveragePercent = (count: number) => signals.length ? Math.round((count / signals.length) * 100) : 0;
  const milestoneCounts = signals.reduce<Record<string, number>>((counts, item) => {
    const milestone = classifyCompanyMilestone(item);
    counts[milestone.status] = (counts[milestone.status] || 0) + 1;
    return counts;
  }, {});
  const milestoneLabel = (status: string) => ({
    primary_source_record: fa ? "رکورد از منبع اولیه" : "Primary-source record",
    reported: fa ? "گزارش‌شده" : "Reported",
    needs_review: fa ? "نیازمند بررسی" : "Needs review",
  }[status] || status);
  const categoryLabel = (category: string) => ({
    financing: fa ? "تأمین مالی" : "Financing",
    partnership: fa ? "مشارکت" : "Partnership",
    merger_acquisition: fa ? "ادغام و تملک" : "Mergers & acquisitions",
    regulatory: fa ? "تحول مقرراتی" : "Regulatory",
    clinical_milestone: fa ? "نقطه عطف بالینی" : "Clinical milestone",
    manufacturing: fa ? "تولید و مقیاس‌پذیری" : "Manufacturing & scale-up",
    patent: fa ? "فعالیت پتنت" : "Patent activity",
    patent_record: fa ? "رکورد پتنت؛ بدون برچسب رویداد" : "Patent record; no event tag",
    clinical_trial_record: fa ? "رکورد کارآزمایی؛ بدون ادعای نقطه عطف" : "Clinical-trial record; no milestone claim",
    multiple_event_tags: fa ? "چند برچسب رویداد؛ مبهم" : "Multiple event tags; ambiguous",
    unclassified: fa ? "طبقه‌بندی‌نشده" : "Unclassified",
  }[category] || category.replaceAll("_", " "));
  const tierLabel = (tier: string) => ({
    primary: fa ? "اولیه" : "Primary",
    research: fa ? "پژوهشی" : "Research",
    secondary: fa ? "ثانویه" : "Secondary",
    aggregator: fa ? "تجمیع‌گر" : "Aggregator",
    unknown: fa ? "نامشخص" : "Unknown",
  }[tier] || tier);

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
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 9, margin: "16px 0" }}>
        <div className="intel-record">
          <span className="intel-disclaimer">{fa ? "آخرین تاریخ انتشار" : "Latest publication date"}</span>
          <strong>{latest ? fmt.format(new Date(latest)) : (fa ? "در دسترس نیست" : "Not available")}</strong>
        </div>
        <div className="intel-record">
          <span className="intel-disclaimer">{fa ? "دارای نام منبع" : "Named source"}</span>
          <strong>{number.format(sourceNamed)} / {number.format(signals.length)}</strong>
        </div>
        <div className="intel-record">
          <span className="intel-disclaimer">{fa ? "دارای لینک منبع" : "Source URL present"}</span>
          <strong>{number.format(sourceLinked)} / {number.format(signals.length)}</strong>
        </div>
      </div>
      <section className="intel-record" aria-label={fa ? "پروفایل پوشش اطلاعات شرکت" : "Company intelligence coverage profile"} style={{ margin: "16px 0", padding: 16 }}>
        <div className="intel-section-head">
          <div><p className="eyebrow">INTELLIGENCE COVERAGE PROFILE</p><h3>{fa ? "پروفایل پوشش اطلاعاتی" : "Intelligence coverage profile"}</h3></div>
          <strong>{number.format(signals.length)} {fa ? "رکورد بررسی‌شده" : "records assessed"}</strong>
        </div>
        <p className="intel-disclaimer">
          {fa
            ? "این نمایه کامل‌بودن فیلدهای اطلاعاتی را در رکوردهای بارگذاری‌شده می‌سنجد؛ امتیاز کیفیت علمی، اعتبار منبع، عملکرد شرکت یا جامعیت پوشش جهانی نیست."
            : "This profile measures field completeness in the loaded records; it is not a score of scientific quality, source validity, company performance or global coverage."}
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, marginTop: 14 }}>
          {coverageMetrics.map(([label, count]) => (
            <div key={label} style={{ minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: ".76rem", color: "#b8d2d7" }}>
                <span>{label}</span><strong>{number.format(count)} / {number.format(signals.length)} · {number.format(coveragePercent(count))}%</strong>
              </div>
              <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={coveragePercent(count)} style={{ height: 6, borderRadius: 99, background: "rgba(120,170,190,.16)", overflow: "hidden", marginTop: 7 }}>
                <div style={{ width: coveragePercent(count) + "%", height: "100%", borderRadius: 99, background: "#65c8b7" }} />
              </div>
            </div>
          ))}
        </div>
        <p className="intel-disclaimer" style={{ marginTop: 14 }}>
          {fa
            ? "نبود برچسب رویداد یا رده منبع به معنی نبود فعالیت واقعی شرکت نیست؛ ممکن است داده هنوز گردآوری یا طبقه‌بندی نشده باشد."
            : "Missing event tags or source-tier metadata do not mean the company had no real-world activity; records may not yet have been collected or classified."}
        </p>
      </section>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7, margin: "12px 0 18px" }} aria-label={fa ? "ترکیب انواع رکورد" : "Record type composition"}>
        {typeCounts.map(([type, count]) => (
          <span key={type} style={{ border: "1px solid rgba(120,170,190,.2)", borderRadius: 999, padding: "5px 10px", color: "#b8d2d7", fontSize: ".7rem" }}>
            {typeLabel(type === "unclassified" ? null : type)} · {number.format(count)}
          </span>
        ))}
      </div>
      <p className="intel-disclaimer">
        {fa
          ? "ترکیب بالا دسته‌بندی رکوردهای نمایه‌شده را نشان می‌دهد؛ این شمارش به معنی تأیید مستقل نقاط عطف، موفقیت محصول یا جامع‌بودن فعالیت شرکت نیست."
          : "The breakdown above describes indexed record categories; counts are not independent milestone verification, product success or a complete view of company activity."}
      </p>
      {visible.length === 0 ? (
        <div className="intel-empty">{fa ? "برای این شرکت رکورد تاریخ‌دار قابل نمایش نیست." : "No dated records are available for this company."}</div>
      ) : (
        <ol style={{ listStyle: "none", margin: "22px 0", padding: 0, borderInlineStart: "2px solid rgba(95,190,180,.32)" }}>
          {visible.map((item) => {
            const milestone = classifyCompanyMilestone(item);
            return (
            <li key={item.id} style={{ position: "relative", padding: "0 18px 22px 18px", marginInlineStart: 2 }}>
              <span aria-hidden="true" style={{ position: "absolute", insetInlineStart: -7, top: 5, width: 12, height: 12, borderRadius: "50%", background: "#65c8b7", boxShadow: "0 0 0 4px rgba(101,200,183,.12)" }} />
              <article className="intel-record" style={{ margin: 0 }}>
                <div className="intel-record-meta">
                  <span>{typeLabel(item.source_type)}{item.trial_phase ? " · " + item.trial_phase : ""}</span>
                  <time dateTime={item.published_at!}>{fmt.format(new Date(item.published_at!))}</time>
                </div>
                <h3><a href={item.original_url} target="_blank" rel="noopener noreferrer">{item.title_en}</a></h3>
                <p className="intel-disclaimer">{fa ? "طبقه‌بندی رویداد: " : "Milestone classification: "}{categoryLabel(milestone.category)} · {milestoneLabel(milestone.status)}</p>
                <p className="intel-disclaimer">{fa ? "رده منبع: " : "Source tier: "}{tierLabel(milestone.evidenceTier)} · {fa ? "اطمینان منبع: " : "Source confidence: "}{milestone.sourceConfidence} · {fa ? "برچسب صریح رویداد: " : "Explicit event tag: "}{milestone.explicitEventTag ? (fa ? "بله" : "Yes") : (fa ? "خیر" : "No")}</p>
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
            );
          })}
        </ol>
      )}
      {undated.length > 0 && <p className="intel-disclaimer">
        {fa ? "رکوردهای فاقد تاریخ انتشار معتبر: " : "Records without a valid publication date: "}{number.format(undated.length)}. {fa ? "این موارد در خط زمانی تاریخ‌دار قرار نگرفته‌اند." : "These items are excluded from the dated timeline."}
      </p>}
      {dated.length > visible.length && <p className="intel-disclaimer">
        {fa ? "برای خوانایی، فقط ۶۰ رکورد تاریخ‌دار جدیدتر در این نما نمایش داده شده‌اند؛ فهرست کامل‌تر در بخش سوابق شرکت موجود است." : "For readability, only the 60 most recent dated records are shown here; the company evidence feed contains the broader record list."}
      </p>}
    </section>
  );
}
