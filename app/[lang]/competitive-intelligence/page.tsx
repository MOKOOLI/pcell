import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getPipelineStudies, getRecentTrialChanges, getStoryEvidenceGroups, getEntityGraphSummary } from "@/lib/intelligence";
import StoryEvidencePanel from "@/components/StoryEvidencePanel";
import EntityGraphPanel from "@/components/EntityGraphPanel";
import CompetitorWatchlist from "@/components/CompetitorWatchlist";
import { summarizeTherapyTechnology } from "@/lib/company-intelligence-utils.mjs";

export const dynamic = "force-dynamic";

const modalityNames: Record<string, { fa: string; en: string }> = {
  "car-t": { fa: "CAR-T", en: "CAR-T" },
  "tcr-t": { fa: "TCR-T", en: "TCR-T" },
  til: { fa: "TIL", en: "TIL" },
  nk: { fa: "سلول‌های NK", en: "NK cells" },
  nkt: { fa: "سلول‌های NKT", en: "NKT cells" },
  msc: { fa: "سلول‌های مزانشیمی", en: "Mesenchymal stromal cells" },
  ipsc: { fa: "سلول‌های iPSC", en: "iPSC-derived cells" },
  hsc: { fa: "سلول‌های خون‌ساز", en: "Hematopoietic stem cells" },
  hspc: { fa: "سلول‌های بنیادی و پیش‌ساز خون‌ساز", en: "Hematopoietic stem/progenitor cells" },
  treg: { fa: "سلول‌های T تنظیمی", en: "Regulatory T cells" },
  "gamma-delta-t": { fa: "سلول‌های گاما-دلتا T", en: "Gamma-delta T cells" },
  "dendritic-cell": { fa: "سلول‌های دندریتیک", en: "Dendritic cells" },
  "stem-cell": { fa: "سلول بنیادی", en: "Stem cell" },
  "gene-modified-cell": { fa: "سلول‌های اصلاح‌شده ژنتیکی", en: "Gene-modified cells" },
  "exosome---ev": { fa: "اگزوزوم / وزیکول خارج‌سلولی", en: "Exosomes / extracellular vesicles" },
  organoid: { fa: "ارگانوئید", en: "Organoids" },
  "cell-manufacturing": { fa: "تولید سلولی", en: "Cell manufacturing" },
};

function modalityLabel(tag: string, fa: boolean) {
  const key = tag.slice(5);
  return modalityNames[key]?.[fa ? "fa" : "en"] ?? key.toUpperCase().replace(/-/g, " ");
}
function dateLabel(value: string | null | undefined, fmt: Intl.DateTimeFormat) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : fmt.format(date);
}
function display(value: string | null | undefined, fallback: string) {
  return value?.trim() || fallback;
}

export default async function CompetitivePipeline({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const [studies, changeFeed, storyEvidence, entityGraph] = await Promise.all([getPipelineStudies(), getRecentTrialChanges(), getStoryEvidenceGroups(), getEntityGraphSummary()]);
  const changes = changeFeed.events;
  const therapyTechnology = summarizeTherapyTechnology(studies);
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const watchlistCompanies = [...new Set(studies.map((study) => study.company?.trim()).filter((name): name is string => Boolean(name)))].sort((a, b) => a.localeCompare(b));
  type Portfolio = {
    records: typeof studies;
    modalities: Map<string, number>;
    phases: Map<string, number>;
    statuses: Map<string, number>;
    indications: Map<string, number>;
    latest: string | null;
    enrolled: number;
    enrollmentRecords: number;
  };
  const organizations = new Map<string, Portfolio>();
  for (const study of studies) {
    const sponsor = study.company?.trim() || (fa ? "حامی اصلی در رکورد گزارش نشده" : "Lead sponsor not reported");
    if (!organizations.has(sponsor)) organizations.set(sponsor, {
      records: [], modalities: new Map(), phases: new Map(), statuses: new Map(),
      indications: new Map(), latest: null, enrolled: 0, enrollmentRecords: 0,
    });
    const portfolio = organizations.get(sponsor)!;
    portfolio.records.push(study);
    for (const tag of (study.tags ?? []).filter((item) => item.startsWith("tech:"))) {
      portfolio.modalities.set(tag, (portfolio.modalities.get(tag) ?? 0) + 1);
    }
    const phase = study.trial_phase?.trim() || (fa ? "فاز گزارش نشده" : "Phase not reported");
    portfolio.phases.set(phase, (portfolio.phases.get(phase) ?? 0) + 1);
    const status = study.trial_status?.trim() || (fa ? "وضعیت گزارش نشده" : "Status not reported");
    portfolio.statuses.set(status, (portfolio.statuses.get(status) ?? 0) + 1);
    for (const condition of study.conditions ?? []) {
      const normalized = condition.trim();
      if (normalized) portfolio.indications.set(normalized, (portfolio.indications.get(normalized) ?? 0) + 1);
    }
    if (study.published_at && (!portfolio.latest || study.published_at > portfolio.latest)) portfolio.latest = study.published_at;
    if (typeof study.enrollment_count === "number") {
      portfolio.enrolled += study.enrollment_count;
      portfolio.enrollmentRecords += 1;
    }
  }
  const ranked = [...organizations.entries()].sort((a, b) => b[1].records.length - a[1].records.length);
  const named = ranked.filter(([name]) => !name.includes("not reported") && !name.includes("گزارش نشده"));
  const activeStatuses = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]);
  const activeRecords = studies.filter((study) => study.trial_status && activeStatuses.has(study.trial_status.toUpperCase())).length;
  const withConditions = studies.filter((study) => (study.conditions ?? []).length > 0).length;
  const modalityRecords = studies.filter((study) => (study.tags ?? []).some((tag) => tag.startsWith("tech:"))).length;
  const indicationMap = new Map<string, { records: typeof studies; sponsors: Set<string>; active: number; modalities: Set<string> }>();
  for (const study of studies) {
    for (const condition of study.conditions ?? []) {
      const key = condition.trim();
      if (!key) continue;
      if (!indicationMap.has(key)) indicationMap.set(key, { records: [], sponsors: new Set(), active: 0, modalities: new Set() });
      const item = indicationMap.get(key)!;
      item.records.push(study);
      if (study.company?.trim()) item.sponsors.add(study.company.trim());
      if (study.trial_status && activeStatuses.has(study.trial_status.toUpperCase())) item.active += 1;
      for (const tag of (study.tags ?? []).filter((value) => value.startsWith("tech:"))) item.modalities.add(tag);
    }
  }
  const indicationLandscape = [...indicationMap.entries()].sort((a, b) => b[1].records.length - a[1].records.length).slice(0, 20);

  const modalityMap = new Map<string, { records: typeof studies; sponsors: Set<string>; active: number; indications: Set<string> }>();
  for (const study of studies) {
    const tags = [...new Set((study.tags ?? []).filter((tag) => tag.startsWith("tech:")))];
    for (const tag of tags) {
      if (!modalityMap.has(tag)) modalityMap.set(tag, { records: [], sponsors: new Set(), active: 0, indications: new Set() });
      const item = modalityMap.get(tag)!;
      item.records.push(study);
      if (study.company?.trim()) item.sponsors.add(study.company.trim());
      if (study.trial_status && activeStatuses.has(study.trial_status.toUpperCase())) item.active += 1;
      for (const condition of study.conditions ?? []) {
        const normalized = condition.trim();
        if (normalized) item.indications.add(normalized);
      }
    }
  }
  const modalityLandscape = [...modalityMap.entries()]
    .sort((a, b) => b[1].records.length - a[1].records.length);
  const matrixTechnologies = ["car-t", "tcr-t", "nk", "msc", "ipsc"];
  const technologyMatrix = named.map(([company, portfolio]) => ({
    company,
    cells: matrixTechnologies.map((technology) => ({
      technology,
      records: portfolio.records.filter((study) => (study.tags ?? []).includes("tech:" + technology)),
    })),
  })).filter((row) => row.cells.some((cell) => cell.records.length > 0)).slice(0, 30);



  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / COMPETITIVE PIPELINE INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی رقابتی خط توسعه" : "Competitive Pipeline Intelligence"}</h1>
        <p className="intel-sub">{fa ? "تحلیل سبد مطالعات شرکت‌ها بر پایه فیلدهای ساختاریافته ثبت‌شده در ClinicalTrials.gov؛ از فناوری و اندیکاسیون تا فاز، وضعیت و حجم جذب." : "Compare sponsor-linked clinical portfolios using structured ClinicalTrials.gov fields: modality, indication, phase, status and enrollment."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/competitive-intelligence`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "رکوردهای بررسی‌شده" : "Indexed trial records"}</span><strong>{nf.format(studies.length)}</strong></div>
      <div><span>{fa ? "حامیان اصلی دارای نام" : "Named lead sponsors"}</span><strong>{nf.format(named.length)}</strong></div>
      <div><span>{fa ? "مطالعات با وضعیت فعال جذب" : "Currently recruiting / active"}</span><strong>{nf.format(activeRecords)}</strong></div>
    </section>

    <CompetitorWatchlist companies={watchlistCompanies} changes={changes} changesAvailable={changeFeed.available} lang={fa ? "fa" : "en"} />

    <StoryEvidencePanel groups={storyEvidence.groups} available={storyEvidence.available} lang={fa ? "fa" : "en"} />
    <EntityGraphPanel rows={entityGraph.rows} available={entityGraph.available} lang={fa ? "fa" : "en"} />

    <section style={{ margin: "18px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.48)" }}>
      <div className="intel-section-head" style={{ marginBottom: 12 }}>
        <div><p className="eyebrow">REGISTRY CHANGE MONITOR</p><h2>{fa ? "پایش تغییرات رقبا و مطالعات" : "Competitor & trial change monitor"}</h2></div>
        <span>{fa ? "۱۰۰ تغییر اخیر ثبت‌شده" : "Latest 100 detected changes"}</span>
      </div>
      {!changeFeed.available ? <p role="status" style={{ color: "#e6bd83", fontSize: ".76rem", margin: 0 }}>{fa ? "تاریخچه تغییرات در حال حاضر قابل بارگذاری نیست؛ لطفاً بعداً دوباره تلاش کنید." : "Change history is temporarily unavailable. Please try again later."}</p> : changes.length === 0 ? <p style={{ color: "#91a8b5", fontSize: ".76rem", margin: 0 }}>{fa ? "هنوز رویداد تغییری ثبت نشده است. تاریخچه از اجرای بعدی گردآورنده پس از استقرار نسخه پایش آغاز می‌شود؛ داده‌های قبلی به‌صورت گذشته‌نگر حدس زده نمی‌شوند." : "No change events have been recorded yet. History begins with the first collector run after the change-monitor version is deployed; earlier changes are not inferred retrospectively."}</p> :
        <div style={{ display: "grid", gap: 9 }}>
          {changes.map((event) => {
            const fieldLabels: Record<string, string> = {
              trial_status: fa ? "وضعیت مطالعه" : "Trial status",
              trial_phase: fa ? "فاز" : "Phase",
              company: fa ? "حامی اصلی" : "Lead sponsor",
              enrollment_count: fa ? "حجم جذب هدف" : "Target enrollment",
              completion_date: fa ? "تاریخ تکمیل" : "Completion date",
              start_date: fa ? "تاریخ شروع" : "Start date",
              conditions: fa ? "اندیکاسیون‌ها" : "Conditions",
              interventions: fa ? "مداخلات" : "Interventions",
              countries: fa ? "کشورها" : "Countries",
              results_available: fa ? "وضعیت انتشار نتایج" : "Results availability",
              title_en: fa ? "عنوان مطالعه" : "Study title",
              study_type: fa ? "نوع مطالعه" : "Study type",
            };
            const valueText = (value: unknown) => {
              const raw = value == null ? "—" : typeof value === "string" ? value : JSON.stringify(value);
              return raw.length > 150 ? raw.slice(0, 147) + "…" : raw;
            };
            return <article key={event.id} style={{ borderTop: "1px solid rgba(153,183,197,.12)", paddingTop: 9, display: "grid", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <strong style={{ color: "#e1edf0", fontSize: ".78rem" }}>{event.company || (fa ? "حامی گزارش نشده" : "Sponsor not reported")} · {fieldLabels[event.field_name] || event.field_name}</strong>
                <span style={{ color: "#8199a6", fontSize: ".65rem" }}>{dateLabel(event.detected_at, fmt)}</span>
              </div>
              <div style={{ color: "#aebfc8", fontSize: ".7rem" }}>{valueText(event.old_value)} <span style={{ color: "#58e0c2" }}>→</span> {valueText(event.new_value)}</div>
              <a href={event.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#78d8c6", fontSize: ".68rem", width: "fit-content" }}>{event.external_id} · {fa ? "مشاهده منبع رجیستری" : "Open registry source"}</a>
            </article>;
          })}
        </div>}
      <p style={{ color: "#8199a6", fontSize: ".65rem", margin: "12px 0 0" }}>{fa ? "این پایش، اختلاف بین دو نسخه متوالی از داده‌های رجیستری را ثبت می‌کند؛ زمان کشف ممکن است با زمان واقعی تغییر در منبع متفاوت باشد." : "Events represent differences between consecutive registry snapshots; detection time may differ from the actual source-change time."}</p>
    </section>

    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10, margin: "16px 0 26px" }}>
      <div style={{ border: "1px solid rgba(120,170,190,.16)", borderRadius: 12, padding: 14 }}><span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "رکوردهای دارای اندیکاسیون" : "Records with condition data"}</span><strong style={{ display: "block", color: "#dce9ed", fontSize: "1.25rem", marginTop: 6 }}>{nf.format(withConditions)}</strong></div>
      <div style={{ border: "1px solid rgba(120,170,190,.16)", borderRadius: 12, padding: 14 }}><span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "رکوردهای دارای برچسب فناوری" : "Records with taxonomy tags"}</span><strong style={{ display: "block", color: "#dce9ed", fontSize: "1.25rem", marginTop: 6 }}>{nf.format(modalityRecords)}</strong></div>
      <div style={{ border: "1px solid rgba(120,170,190,.16)", borderRadius: 12, padding: 14 }}><span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "آخرین به‌روزرسانی داده" : "Latest registry update"}</span><strong style={{ display: "block", color: "#dce9ed", fontSize: ".9rem", marginTop: 8 }}>{dateLabel(studies.find((s) => s.published_at)?.published_at, fmt) ?? (fa ? "نامشخص" : "Not reported")}</strong></div>
    </section>

    <div className="intel-section-head">
      <div><p className="eyebrow">MODALITY INTELLIGENCE</p><h2>{fa ? "نقشه هوشمندی فناوری‌های سلولی" : "Cell therapy modality landscape"}</h2></div>
      <span>{fa ? "بر پایه برچسب‌های فناوری در رکوردهای فعلی" : "Based on modality tags in the indexed records"}</span>
    </div>
    {modalityLandscape.length === 0 ? <div className="intel-empty">{fa ? "در رکوردهای فعلی برچسب فناوری قابل تحلیل وجود ندارد؛ این وضعیت به معنی نبود مطالعه در آن فناوری‌ها نیست." : "No modality tags are available in the current indexed records; this does not mean there are no studies in those modalities."}</div> :
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, marginBottom: 12 }}>
        {modalityLandscape.map(([tag, item]) => <article key={tag} style={{ border: "1px solid rgba(88,224,194,.2)", borderRadius: 12, padding: 14, background: "rgba(12,31,43,.48)" }}>
          <h3 style={{ margin: "0 0 12px", color: "#e5f1f4", fontSize: ".86rem" }}>{modalityLabel(tag, fa)}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
            <div><strong style={{ display: "block", color: "#58e0c2", fontSize: "1.2rem" }}>{nf.format(item.records.length)}</strong><small style={{ color: "#91a8b5", fontSize: ".65rem" }}>{fa ? "رکورد مطالعه" : "Study records"}</small></div>
            <div><strong style={{ display: "block", color: "#dce9ed", fontSize: "1.2rem" }}>{nf.format(item.sponsors.size)}</strong><small style={{ color: "#91a8b5", fontSize: ".65rem" }}>{fa ? "حامی نام‌دار" : "Named sponsors"}</small></div>
            <div><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(item.active)}</strong><small style={{ color: "#91a8b5", fontSize: ".65rem" }}>{fa ? "فعال/در حال جذب" : "Active / recruiting"}</small></div>
            <div><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(item.indications.size)}</strong><small style={{ color: "#91a8b5", fontSize: ".65rem" }}>{fa ? "اندیکاسیون یکتا" : "Distinct conditions"}</small></div>
          </div>
          <details style={{ marginTop: 10 }}>
            <summary style={{ cursor: "pointer", color: "#78d8c6", fontSize: ".68rem" }}>{fa ? "مشاهده حامیان" : "View sponsors"}</summary>
            <div style={{ color: "#aebfc8", fontSize: ".68rem", marginTop: 6 }}>{[...item.sponsors].sort().join(" · ") || (fa ? "حامی مشخص نشده" : "No named sponsor")}</div>
          </details>
        </article>)}
      </section>}
    <p style={{ color: "#91a8b5", fontSize: ".7rem", margin: "0 0 26px" }}>{fa ? "یک مطالعه ممکن است چند برچسب فناوری داشته باشد؛ بنابراین جمع رکوردهای کارت‌ها الزاماً برابر تعداد کل مطالعات نیست. این آمار پوشش داده‌های نمایه‌شده را نشان می‌دهد، نه سهم بازار یا برتری بالینی." : "A study may carry multiple modality tags, so card totals can exceed the number of unique studies. These figures describe indexed-data coverage, not market share or clinical superiority."}</p>

    <div className="intel-section-head">
    <section style={{ margin: "18px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.48)" }}>
      <div className="intel-section-head" style={{ marginBottom: 12 }}>
        <div><p className="eyebrow">GLOBAL THERAPEUTIC TECHNOLOGY LANDSCAPE</p><h2>{fa ? "نقشه جهانی فناوری‌های درمانی" : "Global therapeutic technology landscape"}</h2></div>
        <span>{fa ? "بر پایه زیرمجموعه رکوردهای کارآزمایی بارگذاری‌شده" : "Based on the loaded clinical-trial record subset"}</span>
      </div>
      <div className="intel-stats">
        <div><span>{fa ? "رکوردهای بررسی‌شده" : "Records assessed"}</span><strong>{nf.format(therapyTechnology.totalRecords)}</strong></div>
        <div><span>{fa ? "دارای اشاره فناوری" : "With modality mention"}</span><strong>{nf.format(therapyTechnology.recordsWithMentions)}</strong></div>
        <div><span>{fa ? "نیازمند بازبینی" : "Text-only / review"}</span><strong>{nf.format(therapyTechnology.recordsNeedingReview)}</strong></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 9, marginTop: 12 }}>
        {Object.entries(therapyTechnology.technologies).map(([technology, item]) => <article key={technology} style={{ border: "1px solid rgba(120,170,190,.16)", borderRadius: 10, padding: 12 }}>
          <strong style={{ color: "#58e0c2", fontSize: "1rem" }}>{technology}</strong>
          <div style={{ color: "#e1edf0", fontSize: "1.25rem", fontWeight: 700, marginTop: 5 }}>{nf.format(item.records)}</div>
          <small style={{ color: "#91a8b5" }}>{fa ? "رکورد" : "records"} · {nf.format(item.explicitTagRecords)} {fa ? "برچسب صریح" : "explicit tags"}</small>
          <div style={{ color: "#91a8b5", fontSize: ".68rem", marginTop: 4 }}>{nf.format(item.textMentionRecords)} {fa ? "اشاره متنی نیازمند بازبینی" : "text mentions to review"}</div>
        </article>)}
      </div>
      <p className="intel-disclaimer">{fa
        ? "این نما فقط زیرمجموعه حداکثر ۵۰۰ رکورد کارآزمایی بارگذاری‌شده را تحلیل می‌کند، نه کل بازار جهانی. برچسب‌های صریح و اشاره‌های متنی جدا شده‌اند؛ یک رکورد می‌تواند چند فناوری را شامل شود. تعدادها شاخص پوشش داده‌اند، نه تعداد محصولات منحصربه‌فرد، سهم بازار یا اعتبارسنجی بالینی."
        : "This view analyzes only the loaded subset of up to 500 trial records, not the entire global market. Explicit tags are separated from text mentions; one record may mention multiple modalities. Counts describe indexed-data coverage, not unique products, market share or clinical validation."}</p>
    </section>

    <section style={{ margin: "18px 0 28px", border: "1px solid rgba(88,224,194,.2)", borderRadius: 14, padding: 16, background: "rgba(12,31,43,.48)" }}>
      <div className="intel-section-head" style={{ marginBottom: 12 }}>
        <div><p className="eyebrow">THERAPEUTIC COMPANY MATRIX</p><h2>{fa ? "ماتریس رقابتی شرکت‌ها بر اساس فناوری" : "Therapeutic company matrix"}</h2></div>
        <span>{fa ? "حداکثر ۳۰ حامی دارای رکورد فناوری صریح" : "Up to 30 sponsors with explicit modality-tagged records"}</span>
      </div>
      {technologyMatrix.length === 0 ? <div className="intel-empty">{fa ? "در زیرمجموعه فعلی، رکورد دارای برچسب صریح برای این فناوری‌ها پیدا نشد." : "No explicitly tagged records for these modalities were found in the loaded subset."}</div> : <div className="intel-table-wrap">
        <table className="intel-table">
          <thead><tr><th>{fa ? "حامی اصلی ثبت‌شده" : "Recorded lead sponsor"}</th>{matrixTechnologies.map((technology) => <th key={technology}>{technology.toUpperCase()}</th>)}</tr></thead>
          <tbody>{technologyMatrix.map((row) => <tr key={row.company}>
            <th scope="row">{row.company}</th>
            {row.cells.map((cell) => <td key={cell.technology}>
              {cell.records.length === 0 ? <span style={{ color: "#8199a6" }}>—</span> : <details>
                <summary style={{ cursor: "pointer", color: "#58e0c2", fontWeight: 700 }}>{nf.format(cell.records.length)}</summary>
                <div style={{ minWidth: 190, maxWidth: 320, whiteSpace: "normal", padding: "8px 0", display: "grid", gap: 7 }}>
                  {cell.records.slice(0, 8).map((study) => <div key={study.id}>
                    <a href={study.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#dce9ed", fontSize: ".7rem" }}>{study.title_en || study.external_id}</a>
                    <small style={{ display: "block", color: "#91a8b5" }}>{study.external_id || "Registry ID not reported"} · {study.trial_phase || (fa ? "فاز نامشخص" : "Phase not reported")}</small>
                  </div>)}
                  {cell.records.length > 8 && <small style={{ color: "#91a8b5" }}>{fa ? "و " : "and "}{nf.format(cell.records.length - 8)} {fa ? "رکورد دیگر" : "more records"}</small>}
                </div>
              </details>}
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>}
      <p className="intel-disclaimer">{fa
        ? "ماتریس فقط برچسب‌های صریح tech: در زیرمجموعه رکوردهای بارگذاری‌شده را می‌شمارد. نام حامی از فیلد Lead Sponsor رجیستری می‌آید و اثبات‌کننده مالکیت محصول یا توسعه‌دهنده فناوری نیست. نبود عدد به معنی نبود فعالیت نیست؛ پوشش جست‌وجو محدود است."
        : "The matrix counts only explicit tech: tags in the loaded trial subset. Sponsor names come from the registry's Lead Sponsor field and do not establish product ownership or technology development. A blank cell does not mean no activity; search coverage is limited."}</p>
    </section>

      <div><p className="eyebrow">INDICATION COMPETITIVE LANDSCAPE</p><h2>{fa ? "نقشه رقابت بر اساس اندیکاسیون" : "Competitive landscape by indication"}</h2></div>
      <span>{fa ? "۲۰ اندیکاسیون پرتکرار در رکوردهای فعلی" : "Top 20 conditions in the indexed subset"}</span>
    </div>
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 10, marginBottom: 28 }}>
      {indicationLandscape.map(([condition, item]) => <article key={condition} style={{ border: "1px solid rgba(120,170,190,.16)", borderRadius: 12, padding: 14, background: "rgba(12,31,43,.48)" }}>
        <h3 style={{ margin: "0 0 10px", color: "#e5f1f4", fontSize: ".86rem" }}>{condition}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 6 }}>
          <div><strong style={{ display: "block", color: "#58e0c2" }}>{nf.format(item.records.length)}</strong><small style={{ color: "#91a8b5", fontSize: ".62rem" }}>{fa ? "مطالعه" : "Studies"}</small></div>
          <div><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(item.sponsors.size)}</strong><small style={{ color: "#91a8b5", fontSize: ".62rem" }}>{fa ? "حامی یکتا" : "Sponsors"}</small></div>
          <div><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(item.active)}</strong><small style={{ color: "#91a8b5", fontSize: ".62rem" }}>{fa ? "فعال/در حال جذب" : "Active"}</small></div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
          {[...item.modalities].slice(0, 4).map((tag) => <span key={tag} style={{ border: "1px solid rgba(88,224,194,.2)", borderRadius: 16, padding: "3px 7px", color: "#bfe9e1", fontSize: ".62rem" }}>{modalityLabel(tag, fa)}</span>)}
          {!item.modalities.size && <span style={{ color: "#8199a6", fontSize: ".62rem" }}>{fa ? "فناوری برچسب‌گذاری نشده" : "Modality not tagged"}</span>}
        </div>
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: "pointer", color: "#78d8c6", fontSize: ".68rem" }}>{fa ? "مشاهده حامیان" : "View sponsors"}</summary>
          <div style={{ color: "#aebfc8", fontSize: ".68rem", marginTop: 6 }}>{[...item.sponsors].sort().join(" · ") || (fa ? "حامی مشخص نشده" : "No named sponsor")}</div>
        </details>
      </article>)}
    </section>
    <p style={{ color: "#91a8b5", fontSize: ".72rem", margin: "-12px 0 26px" }}>{fa ? "تعداد بیشتر رکوردها فقط نشان‌دهنده پوشش بیشتر در مجموعه داده فعلی است؛ این شاخص به‌تنهایی اندازه بازار، نیاز درمانی برآورده‌نشده یا جذابیت تجاری را اندازه نمی‌گیرد." : "Higher record counts indicate greater representation in the current dataset only; they do not measure market size, unmet medical need or commercial attractiveness."}</p>

    <div className="intel-section-head">
      <div><p className="eyebrow">SOURCE-LINKED PORTFOLIOS</p><h2>{fa ? "مقایسه سبد مطالعات حامیان" : "Sponsor portfolio comparison"}</h2></div>
      <span>{fa ? "مرتب‌شده بر اساس تعداد رکوردهای مطالعه" : "Sorted by indexed study records"}</span>
    </div>

    {ranked.length === 0 ? <div className="intel-empty">{fa ? "هنوز رکوردی از مطالعات بالینی در پایگاه موجود نیست." : "No clinical-trial records are currently indexed."}</div> :
      <section style={{ display: "grid", gap: 14 }}>
        {ranked.map(([sponsor, portfolio]) => {
          const topIndications = [...portfolio.indications.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
          const techs = [...portfolio.modalities.entries()].sort((a, b) => b[1] - a[1]);
          return <article key={sponsor} style={{ border: "1px solid rgba(120,170,190,.18)", borderRadius: 14, padding: 18, background: "rgba(12,31,43,.62)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: "0 0 5px", color: "#e5f1f4" }}>{sponsor}</h3>
                <span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{nf.format(portfolio.records.length)} {fa ? "رکورد مطالعه" : "study records"}{portfolio.latest ? ` · ${dateLabel(portfolio.latest, fmt)}` : ""}</span>
              </div>
              <strong style={{ color: "#58e0c2", fontSize: "1.25rem" }}>{nf.format(portfolio.records.length)}</strong>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, margin: "13px 0" }}>
              {techs.length ? techs.map(([tag, count]) => <span key={tag} style={{ border: "1px solid rgba(88,224,194,.22)", borderRadius: 20, padding: "5px 9px", color: "#bfe9e1", fontSize: ".72rem" }}>{modalityLabel(tag, fa)} · {nf.format(count)}</span>) : <span style={{ color: "#91a8b5", fontSize: ".72rem" }}>{fa ? "برچسب فناوری در رکوردهای این حامی گزارش نشده" : "No modality taxonomy tags reported in this sponsor's records"}</span>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, margin: "12px 0" }}>
              <div><span style={{ color: "#91a8b5", fontSize: ".68rem" }}>{fa ? "مجموع جذب گزارش‌شده در رکوردها" : "Reported enrollment total"}</span><strong style={{ display: "block", color: "#dce9ed" }}>{portfolio.enrollmentRecords ? nf.format(portfolio.enrolled) : "—"}</strong><small style={{ color: "#8199a6" }}>{nf.format(portfolio.enrollmentRecords)} {fa ? "رکورد دارای داده جذب" : "records with enrollment data"}</small></div>
              <div><span style={{ color: "#91a8b5", fontSize: ".68rem" }}>{fa ? "تعداد اندیکاسیون‌های یکتا" : "Distinct reported conditions"}</span><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(portfolio.indications.size)}</strong></div>
              <div><span style={{ color: "#91a8b5", fontSize: ".68rem" }}>{fa ? "تعداد فازهای گزارش‌شده" : "Reported phase categories"}</span><strong style={{ display: "block", color: "#dce9ed" }}>{nf.format(portfolio.phases.size)}</strong></div>
            </div>

            {topIndications.length > 0 && <div style={{ margin: "12px 0" }}>
              <span style={{ color: "#91a8b5", fontSize: ".7rem" }}>{fa ? "اندیکاسیون‌های پرتکرار در رکوردها" : "Most frequent reported conditions"}</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>{topIndications.map(([condition, count]) => <span key={condition} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 18, padding: "4px 8px", color: "#b9cbd2", fontSize: ".68rem" }}>{condition} · {nf.format(count)}</span>)}</div>
            </div>}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 13 }}>
              {[...portfolio.phases.entries()].sort((a,b) => a[0].localeCompare(b[0])).map(([phase,count]) => <span key={phase} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 20, padding: "4px 8px", color: "#aebfc8", fontSize: ".68rem" }}>{phase} · {nf.format(count)}</span>)}
              {[...portfolio.statuses.entries()].sort((a,b) => b[1]-a[1]).map(([status,count]) => <span key={status} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 20, padding: "4px 8px", color: "#aebfc8", fontSize: ".68rem" }}>{status} · {nf.format(count)}</span>)}
            </div>

            <details>
              <summary style={{ cursor: "pointer", color: "#78d8c6", fontSize: ".8rem" }}>{fa ? "بازبینی رکوردهای منبع و شناسه NCT" : "Inspect source records and NCT identifiers"} ({nf.format(portfolio.records.length)})</summary>
              <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                {portfolio.records.slice(0, 25).map((record) => <div key={record.id} style={{ borderTop: "1px solid rgba(153,183,197,.12)", paddingTop: 9 }}>
                  <a href={record.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#e1edf0", textDecoration: "none", fontSize: ".8rem" }}>{record.title_en}</a>
                  <div style={{ color: "#91a8b5", fontSize: ".68rem", marginTop: 4 }}>
                    {record.external_id ?? "NCT ID not stored"} · {record.trial_phase || (fa ? "فاز گزارش نشده" : "Phase not reported")} · {record.trial_status || (fa ? "وضعیت گزارش نشده" : "Status not reported")}
                  </div>
                  {(record.conditions?.length || record.interventions?.length) ? <div style={{ color: "#a9bdc6", fontSize: ".68rem", marginTop: 4 }}>
                    {record.conditions?.length ? `${fa ? "اندیکاسیون" : "Conditions"}: ${record.conditions.slice(0, 4).join(", ")}` : ""}
                    {record.interventions?.length ? ` · ${fa ? "مداخلات" : "Interventions"}: ${record.interventions.slice(0, 4).join(", ")}` : ""}
                  </div> : null}
                  <div style={{ color: "#8199a6", fontSize: ".65rem", marginTop: 3 }}>
                    {record.enrollment_count != null ? `${fa ? "جذب" : "Enrollment"}: ${nf.format(record.enrollment_count)}` : (fa ? "داده جذب ثبت نشده" : "Enrollment not reported")}
                    {record.countries?.length ? ` · ${record.countries.slice(0, 5).join(", ")}` : ""}
                    {record.results_available === true ? ` · ${fa ? "نتایج ثبت شده" : "Results posted"}` : ""}
                  </div>
                </div>)}
                {portfolio.records.length > 25 && <p style={{ color: "#91a8b5", fontSize: ".7rem" }}>{fa ? "برای حفظ خوانایی، ۲۵ رکورد نخست نمایش داده شده‌اند." : "Showing the first 25 records for readability."}</p>}
              </div>
            </details>
          </article>;
        })}
      </section>}

    <p className="intel-disclaimer">{fa
      ? "روش‌شناسی و محدودیت‌ها: این نما از حداکثر ۵۰۰ رکورد منتشرشده و تازه‌ترِ موجود در پایگاه PCELL استفاده می‌کند؛ گردآورنده نیز جست‌وجوهای موضوعی مشخصی را در ClinicalTrials.gov اجرا می‌کند، بنابراین پوشش آن جامع نیست. نام شرکت از فیلد حامی اصلی ثبت‌شده در منبع گرفته شده و مالکیت محصول را اثبات نمی‌کند. اندیکاسیون‌ها و مداخلات، اصطلاحات ثبت‌شده در رجیستری‌اند و ممکن است نیازمند نرمال‌سازی باشند. مجموع جذب، جمع مقادیر گزارش‌شده در مطالعات است و تعداد افراد یکتا نیست. نبود رکورد در یک حوزه به معنی خلأ بازار یا نبود فعالیت رقبا نیست."
      : "Methodology and limitations: this view uses up to 500 of the latest published trial records indexed by PCELL; the collector itself runs a defined set of topic searches on ClinicalTrials.gov, so coverage is not exhaustive. Organization names come from the registry's lead-sponsor field and do not establish product ownership. Conditions and interventions retain registry terminology and may require normalization. Enrollment totals sum reported study targets and are not unique participant counts. An absent record does not establish a market gap or competitor inactivity."}</p>
  </main>;
}
