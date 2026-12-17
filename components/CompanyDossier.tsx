"use client";

import type { CompanyProfile, PipelineStudy } from "@/lib/intelligence";
import { summarizeCompanyEvidenceLinks, summarizeCompanyMilestones, summarizeTherapyTechnology } from "@/lib/company-intelligence-utils.mjs";

type Props = { company: CompanyProfile; signals: PipelineStudy[]; trials: PipelineStudy[]; lang: "fa" | "en" };
const labels: Record<string, [string, string]> = {
  clinical_trial: ["کارآزمایی بالینی", "Clinical trial"],
  regulatory: ["اطلاعات نظارتی", "Regulatory"],
  company: ["اطلاعات شرکت", "Company update"],
  news: ["خبر صنعتی", "Industry news"],
  literature: ["مقاله علمی", "Scientific literature"],
  patent: ["سند پتنت", "Patent record"],
};

export default function CompanyDossier({ company, signals, trials, lang }: Props) {
  const fa = lang === "fa";
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const date = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const hasText = (value: unknown) => typeof value === "string" && Boolean(value.trim());
  const sourceTypes = [...new Set(signals.map((s) => s.source_type).filter((v): v is string => hasText(v)))].sort();
  const recent = signals.slice(0, 30);
  const traceability = {
    source: signals.filter((s) => hasText(s.source_name)).length,
    url: signals.filter((s) => hasText(s.original_url)).length,
    date: signals.filter((s) => Boolean(s.published_at)).length,
    typed: signals.filter((s) => Boolean(s.source_type)).length,
  };
  const percent = (count: number) => signals.length ? Math.round((count / signals.length) * 100) : 0;
  const evidenceAudit = summarizeCompanyEvidenceLinks(signals);
  const milestoneAudit = summarizeCompanyMilestones(signals);
  const technologyAudit = summarizeTherapyTechnology(signals);
  const label = (value: string | null | undefined) => value ? labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ") : fa ? "نامشخص" : "Unclassified";
  return (
    <section className="company-dossier">
      <div className="company-dossier-actions">
        <div><p className="eyebrow">PCELL / COMPANY INTELLIGENCE</p><h2>{fa ? "پرونده تحلیلی شرکت" : "Company intelligence dossier"}</h2>
          <p>{fa ? "خروجی قابل چاپ از داده‌های نمایه‌شده و شواهد قابل ردیابی" : "A printable snapshot of indexed records and traceable evidence."}</p></div>
        <button type="button" onClick={() => window.print()}>{fa ? "چاپ / ذخیره PDF" : "Print / Save PDF"} ↗</button>
      </div>
      <div className="company-dossier-print">
        <header className="dossier-report-header">
          <p>PCELL · CELL & GENE THERAPY INTELLIGENCE</p>
          <h1>{company.company}</h1>
          <span>{fa ? "پرونده شواهد و سیگنال‌های عمومی" : "Public evidence & intelligence brief"}</span>
        </header>
        <div className="dossier-report-metrics">
          <div><span>{fa ? "کل رکوردهای پیوندخورده" : "Linked records"}</span><b>{number.format(company.total_signals)}</b></div>
          <div><span>{fa ? "کارآزمایی‌ها" : "Clinical-trial records"}</span><b>{number.format(company.trials)}</b></div>
          <div><span>{fa ? "پتنت‌ها" : "Patent records"}</span><b>{number.format(company.patents)}</b></div>
          <div><span>{fa ? "سیگنال‌های نظارتی" : "Regulatory signals"}</span><b>{number.format(company.regulatory)}</b></div>
        </div>
        <section className="dossier-report-section">
          <h2>{fa ? "پوشش شواهد" : "Evidence coverage"}</h2>
          <p>{fa ? "دسته‌های منبع موجود در رکوردهای بارگذاری‌شده:" : "Source categories represented in the loaded records:"} {sourceTypes.map(label).join(" · ") || (fa ? "ثبت نشده" : "Not recorded")}</p>
          <p>{fa ? "رکوردهای دارای نام منبع مشخص:" : "Records with a named source:"} {number.format(signals.filter((s) => Boolean(s.source_name)).length)} / {number.format(signals.length)}</p>
          <p>{fa ? "آخرین فعالیت ثبت‌شده:" : "Latest indexed activity:"} {company.latest_at ? date.format(new Date(company.latest_at)) : (fa ? "نامشخص" : "Not available")}</p>
        </section>
        <section className="dossier-report-section">
          <h2>{fa ? "ممیزی نوع رابطه و سطح اطمینان" : "Relationship & confidence audit"}</h2>
          <p className="dossier-report-muted">{fa
            ? "این بخش نوع انتساب ثبت‌شده و سطح اطمینان پیوندهای داده را خلاصه می‌کند؛ انتساب نام شرکت به‌تنهایی مالکیت، مجوز بهره‌برداری یا مشارکت قراردادی را اثبات نمی‌کند."
            : "This section summarizes the recorded attribution type and link-confidence metadata; a company-name association alone does not establish ownership, licensing or a contractual partnership."}</p>
          <div className="dossier-report-metrics">
            <div><span>{fa ? "پیوندهای نیازمند بازبینی" : "Links needing review"}</span><b>{number.format(evidenceAudit.needsReview)} / {number.format(evidenceAudit.total)}</b></div>
            <div><span>{fa ? "اطمینان بالا" : "High confidence"}</span><b>{number.format(evidenceAudit.confidence.high)}</b></div>
            <div><span>{fa ? "اطمینان متوسط" : "Medium confidence"}</span><b>{number.format(evidenceAudit.confidence.medium)}</b></div>
            <div><span>{fa ? "اطمینان پایین یا نامشخص" : "Low or unknown confidence"}</span><b>{number.format(evidenceAudit.confidence.low + evidenceAudit.confidence.unknown)}</b></div>
          </div>
          <ul className="dossier-evidence-list">
            {Object.entries(evidenceAudit.relationships).map(([relationship, count]) => <li key={relationship}>
              <strong>{relationship.replaceAll("_", " ")}</strong>
              <span>{number.format(count)} {fa ? "رکورد" : "records"}</span>
            </li>)}
          </ul>
          <p className="dossier-report-muted">{fa
            ? "سطح اطمینان، کیفیت پیوند در داده‌های نمایه‌شده را توصیف می‌کند و ارزیابی مستقل اعتبار علمی، وضعیت حقوقی یا صحت رابطه نیست."
            : "Confidence describes the indexed data-link assessment; it is not an independent evaluation of scientific validity, legal status or the truth of a relationship."}</p>
        </section>
        <section className="dossier-report-section">
          <h2>{fa ? "نمای رویدادهای تجاری و نقاط عطف" : "Business events & milestone overview"}</h2>
          <p className="dossier-report-muted">{fa
            ? "شمارش زیر از برچسب‌های صریح رویداد و فراداده منابع استخراج شده است؛ گزارش خبری یا رکورد اولیه به‌تنهایی وقوع قطعی معامله یا مشارکت را اثبات نمی‌کند."
            : "Counts below are derived from explicit event tags and source metadata; a news report or primary-source record alone does not establish that a deal or partnership is conclusively verified."}</p>
          <div className="dossier-report-metrics">
            <div><span>{fa ? "کل رکوردهای بررسی‌شده" : "Records assessed"}</span><b>{number.format(milestoneAudit.total)}</b></div>
            <div><span>{fa ? "دارای برچسب صریح رویداد" : "Explicitly tagged events"}</span><b>{number.format(milestoneAudit.explicitlyTagged)}</b></div>
            <div><span>{fa ? "رکورد از منبع اولیه" : "Primary-source records"}</span><b>{number.format(milestoneAudit.statuses.primary_source_record)}</b></div>
            <div><span>{fa ? "نیازمند بررسی" : "Needs review"}</span><b>{number.format(milestoneAudit.statuses.needs_review)}</b></div>
          </div>
          <ul className="dossier-evidence-list">
            {Object.entries(milestoneAudit.categories).map(([category, count]) => <li key={category}>
              <strong>{category.replaceAll("_", " ")}</strong>
              <span>{number.format(count)} {fa ? "رکورد" : "records"}</span>
            </li>)}
          </ul>
          <p className="dossier-report-muted">{fa
            ? "این شمارش‌ها خلاصه برچسب‌ها و فراداده رکوردهای نمایه‌شده هستند و صحت مستقل معاملات، مشارکت‌ها، تصمیم‌های نظارتی یا نتایج بالینی را تأیید نمی‌کنند."
            : "These counts summarize indexed tags and metadata; they do not independently verify transactions, partnerships, regulatory decisions or clinical outcomes."}</p>
        </section>
        <section className="dossier-report-section">
        <section className="dossier-report-section">
          <h2>{fa ? "نقشه فناوری‌های درمانی" : "Therapeutic technology landscape"}</h2>
          <p className="dossier-report-muted">{fa
            ? "این نما فقط اشاره‌های صریح در برچسب‌ها یا متن رکوردهای بارگذاری‌شده را دسته‌بندی می‌کند؛ اشاره متنی تأییدشده نیست و ممکن است نیازمند بازبینی انسانی باشد."
            : "This view classifies explicit tags or text mentions in the loaded records; a text mention is not a verified modality assignment and may require human review."}</p>
          <div className="dossier-report-metrics">
            <div><span>{fa ? "رکوردهای بررسی‌شده" : "Records assessed"}</span><b>{number.format(technologyAudit.totalRecords)}</b></div>
            <div><span>{fa ? "دارای اشاره فناوری" : "Records with a technology mention"}</span><b>{number.format(technologyAudit.recordsWithMentions)}</b></div>
            <div><span>{fa ? "نیازمند بازبینی" : "Records needing review"}</span><b>{number.format(technologyAudit.recordsNeedingReview)}</b></div>
          </div>
          <ul className="dossier-evidence-list">
            {Object.entries(technologyAudit.technologies).map(([technology, counts]) => <li key={technology}>
              <strong>{technology}</strong>
              <span>{number.format(counts.records)} {fa ? "رکورد" : "records"} · {number.format(counts.explicitTagRecords)} {fa ? "برچسب صریح" : "explicit tags"} · {number.format(counts.textMentionRecords)} {fa ? "اشاره متنی" : "text mentions"}</span>
            </li>)}
          </ul>
          <p className="dossier-report-muted">{fa
            ? "شمارش‌ها تعداد رکوردهای دارای اشاره به هر فناوری هستند؛ معادل تعداد محصولات منحصربه‌فرد، خط لوله تأییدشده، نتیجه بالینی یا سهم بازار نیستند. یک رکورد ممکن است به چند فناوری اشاره کند."
            : "Counts represent records mentioning each modality, not unique products, validated pipelines, clinical outcomes, or market share. One record may mention multiple modalities."}</p>
        </section>
          <h2>{fa ? "ممیزی قابلیت ردیابی داده‌ها" : "Data traceability audit"}</h2>
          <p className="dossier-report-muted">{fa ? "این شاخص‌ها فقط کیفیت فراداده در رکوردهای بارگذاری‌شده را توصیف می‌کنند؛ اعتبار علمی یا صحت محتوای منبع را ارزیابی نمی‌کنند." : "These indicators describe metadata completeness in the loaded records only; they do not assess scientific validity or source accuracy."}</p>
          <div className="dossier-report-metrics">
            <div><span>{fa ? "دارای نام منبع" : "Named source"}</span><b>{number.format(traceability.source)} / {number.format(signals.length)} · {percent(traceability.source)}%</b></div>
            <div><span>{fa ? "دارای لینک منبع" : "Source URL"}</span><b>{number.format(traceability.url)} / {number.format(signals.length)} · {percent(traceability.url)}%</b></div>
            <div><span>{fa ? "دارای تاریخ انتشار" : "Publication date"}</span><b>{number.format(traceability.date)} / {number.format(signals.length)} · {percent(traceability.date)}%</b></div>
            <div><span>{fa ? "دارای نوع منبع" : "Source category"}</span><b>{number.format(traceability.typed)} / {number.format(signals.length)} · {percent(traceability.typed)}%</b></div>
          </div>
          <p>{fa ? "رکوردهای فاقد نام منبع: " : "Records missing a named source: "}{number.format(signals.length - traceability.source)} · {fa ? "فاقد لینک: " : "missing URL: "}{number.format(signals.length - traceability.url)} · {fa ? "فاقد تاریخ: " : "missing date: "}{number.format(signals.length - traceability.date)}</p>
        </section>
        <section className="dossier-report-section">
          <h2>{fa ? "نمای کارآزمایی‌های بالینی" : "Clinical-trial snapshot"}</h2>
          <p className="dossier-report-muted">{fa ? "حداکثر ۳۰ رکورد کارآزمایی از داده‌های پیوندخورده؛ این فهرست لزوماً جامع نیست." : "Up to 30 linked clinical-trial records; this list is not necessarily exhaustive."}</p>
          {trials.slice(0, 30).length ? <ol className="dossier-evidence-list">
            {trials.slice(0, 30).map((trial) => <li key={trial.id}>
              <div className="dossier-evidence-meta"><b>{trial.trial_phase || (fa ? "فاز نامشخص" : "Phase not reported")}</b><span>{trial.trial_status || (fa ? "وضعیت نامشخص" : "Status not reported")}</span></div>
              <strong>{trial.title_en}</strong>
              <p>{fa ? "نوع مطالعه:" : "Study type:"} {trial.study_type || (fa ? "نامشخص" : "Not reported")} · {fa ? "تعداد هدف جذب:" : "Enrollment target:"} {trial.enrollment_count ?? (fa ? "نامشخص" : "Not reported")}</p>
              <p>{fa ? "بیماری‌ها:" : "Conditions:"} {(trial.conditions ?? []).join(" · ") || (fa ? "نامشخص" : "Not reported")}</p>
              <p>{fa ? "مداخلات:" : "Interventions:"} {(trial.interventions ?? []).join(" · ") || (fa ? "نامشخص" : "Not reported")}</p>
              <p>{fa ? "کشورها:" : "Countries:"} {(trial.countries ?? []).join(" · ") || (fa ? "نامشخص" : "Not reported")}</p>
              <a href={trial.original_url} target="_blank" rel="noopener noreferrer">{trial.original_url}</a>
            </li>)}
          </ol> : <p>{fa ? "رکورد کارآزمایی پیوندخورده‌ای موجود نیست." : "No linked clinical-trial records are available."}</p>}
          <p className="dossier-report-muted">{fa ? "وجود رکورد پیوندخورده اثبات‌کننده مالکیت محصول یا جامع‌بودن خط لوله نیست." : "A linked record does not establish product ownership or a complete pipeline."}</p>
        </section>
        <section className="dossier-report-section">
          <h2>{fa ? "آخرین شواهد و رکوردها" : "Recent evidence records"}</h2>
          <p className="dossier-report-muted">{fa ? "حداکثر ۳۰ رکورد از فهرست بارگذاری‌شده؛ این فهرست الزاماً جامع نیست." : "Up to 30 records from the loaded feed; this list is not necessarily exhaustive."}</p>
          {recent.length ? <ol className="dossier-evidence-list">
            {recent.map((s) => <li key={s.id}>
              <div className="dossier-evidence-meta"><b>{label(s.source_type)}</b>{s.published_at && <time>{date.format(new Date(s.published_at))}</time>}</div>
              <strong>{s.title_en}</strong>
              {s.source_name && <span>{fa ? "منبع:" : "Source:"} {s.source_name}</span>}
              {s.summary_en && <p>{s.summary_en.slice(0, 360)}{s.summary_en.length > 360 ? "…" : ""}</p>}
              <a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.original_url}</a>
            </li>)}
          </ol> : <p>{fa ? "رکوردی برای نمایش موجود نیست." : "No records are available to display."}</p>}
        </section>
        <footer className="dossier-report-disclaimer">
          <b>{fa ? "محدودیت‌ها و تفسیر صحیح" : "Interpretation & limitations"}</b>
          <p>{fa ? "این پرونده خلاصه‌ای از داده‌های عمومی نمایه‌شده در PCELL است و پوشش آن ممکن است ناقص یا دارای تأخیر باشد. تعداد رکوردها معادل سهم بازار، ارزش‌گذاری، کیفیت شواهد، مالکیت فعلی پتنت یا برتری علمی و بالینی نیست. نام شرکت یا متقاضی در یک رکورد به‌تنهایی مالکیت محصول یا رابطه قراردادی را اثبات نمی‌کند. پیش از هر تصمیم، منبع اصلی و وضعیت فعلی را مستقلاً بررسی کنید." : "This dossier summarizes public records indexed by PCELL; coverage may be incomplete or delayed. Record counts are not market share, valuation, evidence quality, current patent ownership, or scientific/clinical superiority. A company or patent-applicant name alone does not establish product ownership or a contractual relationship. Independently verify the original source and current status before making decisions."}</p>
          <span>PCELL · Evidence-linked intelligence · pcell-app.vercel.app</span>
        </footer>
      </div>
    </section>
  );
}
