import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getPipelineStudies } from "@/lib/intelligence";

export const dynamic = "force-dynamic";

type Modality = { key: string; fa: string; en: string; terms: RegExp };
const modalities: Modality[] = [
  { key: "CAR-T", fa: "CAR-T", en: "CAR-T", terms: /\bcar[ -]?t\b|chimeric antigen receptor/i },
  { key: "TCR-T", fa: "TCR-T", en: "TCR-T", terms: /\btcr[ -]?t\b|t cell receptor[- ]engineered/i },
  { key: "TIL", fa: "TIL", en: "TIL", terms: /tumou?r infiltrating lymphocyte|\btil therap/i },
  { key: "NK", fa: "سلول‌های NK", en: "NK cells", terms: /natural killer|\bnk cells?\b|\bnkt cells?\b/i },
  { key: "MSC", fa: "سلول‌های مزانشیمی", en: "Mesenchymal stromal cells", terms: /mesenchymal (stem|stromal)|\bmscs?\b/i },
  { key: "iPSC", fa: "سلول‌های iPSC", en: "iPSC-derived", terms: /induced pluripotent|\bipsc\b/i },
  { key: "HSC", fa: "سلول‌های خون‌ساز", en: "Hematopoietic stem cells", terms: /hematopoietic stem|haematopoietic stem|\bhsc(t)?\b/i },
];

function classify(text: string) {
  const found = modalities.filter((m) => m.terms.test(text)).map((m) => m.key);
  return found.length ? found : ["Unclassified"];
}

export default async function CompetitivePipeline({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const studies = await getPipelineStudies();
  const organizations = new Map<string, { records: typeof studies; modalities: Map<string, number>; phases: Map<string, number>; latest: string | null }>();
  for (const study of studies) {
    const organization = study.company?.trim() || (fa ? "سازمان در رکورد مشخص نشده" : "Organization not specified");
    if (!organizations.has(organization)) organizations.set(organization, { records: [], modalities: new Map(), phases: new Map(), latest: null });
    const group = organizations.get(organization)!;
    group.records.push(study);
    for (const modality of classify(`${study.title_en} ${study.summary_en ?? ""}`)) group.modalities.set(modality, (group.modalities.get(modality) ?? 0) + 1);
    const phase = study.trial_phase?.trim() || (fa ? "فاز گزارش نشده" : "Phase not reported");
    group.phases.set(phase, (group.phases.get(phase) ?? 0) + 1);
    if (study.published_at && (!group.latest || study.published_at > group.latest)) group.latest = study.published_at;
  }
  const ranked = [...organizations.entries()].sort((a, b) => b[1].records.length - a[1].records.length);
  const knownOrganizations = ranked.filter(([name]) => !name.includes("not specified") && !name.includes("مشخص نشده"));
  const totalWithOrganization = knownOrganizations.reduce((sum, [, group]) => sum + group.records.length, 0);
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const modalityLabel = (key: string) => modalities.find((m) => m.key === key)?.[fa ? "fa" : "en"] ?? (fa ? "طبقه‌بندی‌نشده" : "Unclassified");
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div><Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / COMPETITIVE PIPELINE INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی رقابتی خط توسعه" : "Competitive Pipeline Intelligence"}</h1>
        <p className="intel-sub">{fa ? "مقایسه شواهد کارآزمایی‌های بالینی و فناوری‌های درمانی در رکوردهای ایندکس‌شده؛ هر عدد به سوابق منبع قابل بازبینی متصل است." : "Compare indexed clinical-trial evidence and therapy modalities, with every count traceable to inspectable source records."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/competitive-intelligence`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa ? "کل رکوردهای کارآزمایی در پایگاه" : "Indexed trial records"}</span><strong>{nf.format(studies.length)}</strong></div>
      <div><span>{fa ? "سازمان‌های دارای نام در رکورد" : "Named organizations"}</span><strong>{nf.format(knownOrganizations.length)}</strong></div>
      <div><span>{fa ? "رکوردهای دارای نام سازمان" : "Records with organization attribution"}</span><strong>{nf.format(totalWithOrganization)}</strong></div>
    </section>
    <div className="intel-section-head"><div><p className="eyebrow">EVIDENCE-BACKED COMPARISON</p><h2>{fa ? "نمای مقایسه سازمان‌ها" : "Organization comparison"}</h2></div><span>{fa ? "مرتب‌شده بر اساس تعداد رکوردهای مرتبط" : "Sorted by linked record count"}</span></div>
    {ranked.length === 0 ? <div className="intel-empty">{fa ? "هنوز رکورد کارآزمایی در پایگاه موجود نیست." : "No indexed trial records are available yet."}</div> :
      <section style={{ display: "grid", gap: 14 }}>
        {ranked.map(([name, group]) => <article key={name} style={{ border: "1px solid rgba(120,170,190,.18)", borderRadius: 14, padding: 18, background: "rgba(12,31,43,.62)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12, flexWrap: "wrap" }}>
            <div><h3 style={{ margin: "0 0 5px", color: "#e5f1f4" }}>{name}</h3><span style={{ color: "#91a8b5", fontSize: ".74rem" }}>{nf.format(group.records.length)} {fa ? "رکورد منبع" : "source records"}{group.latest ? ` · ${fmt.format(new Date(group.latest))}` : ""}</span></div>
            <strong style={{ color: "#58e0c2", fontSize: "1.25rem" }}>{nf.format(group.records.length)}</strong>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, margin: "13px 0" }}>
            {[...group.modalities.entries()].sort((a,b) => b[1]-a[1]).map(([key,count]) => <span key={key} style={{ border: "1px solid rgba(88,224,194,.22)", borderRadius: 20, padding: "5px 9px", color: "#bfe9e1", fontSize: ".72rem" }}>{modalityLabel(key)} · {nf.format(count)}</span>)}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 13 }}>
            {[...group.phases.entries()].sort((a,b) => a[0].localeCompare(b[0])).map(([phase,count]) => <span key={phase} style={{ border: "1px solid rgba(153,183,197,.16)", borderRadius: 20, padding: "4px 8px", color: "#aebfc8", fontSize: ".68rem" }}>{phase} · {nf.format(count)}</span>)}
          </div>
          <details>
            <summary style={{ cursor: "pointer", color: "#78d8c6", fontSize: ".8rem" }}>{fa ? "مشاهده رکوردهای پشتیبان" : "Inspect supporting records"} ({nf.format(group.records.length)})</summary>
            <div style={{ display: "grid", gap: 9, marginTop: 12 }}>
              {group.records.slice(0, 20).map((record) => <div key={record.id} style={{ borderTop: "1px solid rgba(153,183,197,.12)", paddingTop: 9 }}>
                <a href={record.original_url} target="_blank" rel="noopener noreferrer" style={{ color: "#e1edf0", textDecoration: "none", fontSize: ".8rem" }}>{record.title_en}</a>
                <div style={{ color: "#91a8b5", fontSize: ".68rem", marginTop: 4 }}>{record.trial_phase || (fa ? "فاز گزارش نشده" : "Phase not reported")} · {classify(`${record.title_en} ${record.summary_en ?? ""}`).map(modalityLabel).join(", ")}</div>
              </div>)}
              {group.records.length > 20 && <p style={{ color: "#91a8b5", fontSize: ".7rem" }}>{fa ? "برای جلوگیری از طولانی‌شدن صفحه، فقط ۲۰ رکورد نخست نمایش داده شده‌اند." : "Showing the first 20 records to keep this view concise."}</p>}
            </div>
          </details>
        </article>)}
      </section>}
    <p className="intel-disclaimer">{fa ? "محدودیت و تفسیر: نام سازمان از فیلد شرکت/حامی در رکورد ایندکس‌شده گرفته شده و لزوماً مالک محصول یا توسعه‌دهنده درمان نیست. طبقه‌بندی فناوری با تطبیق کلیدواژه در عنوان و خلاصه انجام می‌شود؛ دسته‌ها می‌توانند هم‌پوشانی داشته باشند و «طبقه‌بندی‌نشده» به معنی نبود فناوری نیست. این صفحه فقط داده‌های موجود در پایگاه PCELL را مقایسه می‌کند و پوشش کامل بازار جهانی را ادعا نمی‌کند. پیش از هر تصمیم رقابتی یا سرمایه‌گذاری، منبع اصلی را بررسی کنید." : "Interpretation limits: organization names come from company/sponsor fields in indexed records and do not necessarily identify product owners or therapy developers. Modality labels use keyword matching in titles and summaries; categories may overlap, and unclassified does not mean no modality. This view compares only records currently indexed by PCELL and does not claim complete global market coverage. Verify primary sources before competitive or investment decisions."}</p>
  </main>;
}
