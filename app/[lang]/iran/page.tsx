import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getIranPipelineStudiesWithStatus } from "@/lib/intelligence";
import IranOpportunityRadar from "@/components/IranOpportunityRadar";
import IranIndustryRegistry from "@/components/IranIndustryRegistry";
import IranBuyerDueDiligence from "@/components/IranBuyerDueDiligence";
import IranActorComparator from "@/components/IranActorComparator";

export const dynamic = "force-dynamic";
export const revalidate = 0;


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/iran", titleFa: "نقشه زیست‌بوم سلول‌درمانی و ژن‌درمانی ایران | PCELL", titleEn: "Iran Cell & Gene Therapy Landscape | PCELL", descriptionFa: "نمایی از بازیگران، پژوهش‌ها، مراکز و فعالیت‌های مرتبط با سلول‌درمانی و ژن‌درمانی در ایران.", descriptionEn: "Explore organizations, research, centers and activity related to cell and gene therapy in Iran." });
}

export default async function IranIntelligence({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const result = await getIranPipelineStudiesWithStatus();
  const studies = result.studies;
  const active = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ACTIVE_NOT_RECRUITING", "ENROLLING_BY_INVITATION"]);
  const activeCount = studies.filter(s => s.trial_status && active.has(s.trial_status.toUpperCase())).length;
  const sponsors = [...new Set(studies.map(s => s.company?.trim()).filter((v): v is string => Boolean(v)))].sort((a,b)=>a.localeCompare(b));
  const conditions = new Map<string, number>();
  const modalities = new Map<string, number>();
  for (const study of studies) {
    for (const item of study.conditions ?? []) {
      const key = item.trim();
      if (key) conditions.set(key, (conditions.get(key) ?? 0) + 1);
    }
    for (const tag of study.tags ?? []) {
      if (tag.startsWith("tech:")) modalities.set(tag.slice(5).toUpperCase().replace(/-/g," "), (modalities.get(tag.slice(5).toUpperCase().replace(/-/g," ")) ?? 0) + 1);
    }
  }
  const topConditions = [...conditions.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10);
  const topModalities = [...modalities.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
  const dateFmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle:"medium" });
  const label = (v: string | null | undefined, fallback: string) => v?.trim() || fallback;

  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / IRAN INTELLIGENCE</p>
        <h1>{fa ? "هوشمندی صنعت سلول‌درمانی ایران" : "Iran Cell Therapy Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "پایش شواهد بالینی، حامیان مطالعات، فناوری‌ها و نشانه‌های توسعه صنعت سلول‌درمانی در ایران"
          : "A source-linked view of Iran-based clinical studies, sponsors, modalities and emerging industry signals."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/iran`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    {result.registryFallback ? <p className="intel-disclaimer">{fa ? "نمایش موقت از ClinicalTrials.gov؛ پایگاه داخلی PCELL در دسترس نیست. داده‌ها فقط خواندنی‌اند و ممکن است با نمایه داخلی تفاوت داشته باشند." : "Temporary read-only results from ClinicalTrials.gov; the PCELL database is unavailable. Registry results may differ from the locally indexed view."}</p> : null}
    {!result.available ? <p className="intel-disclaimer">{fa ? "در حال حاضر نه پایگاه داخلی PCELL و نه منبع جایگزین ثبت کارآزمایی در دسترس نیستند؛ صفر بودن شمارنده‌ها به معنی نبود مطالعه نیست." : "Neither the PCELL database nor the public registry fallback is currently available; zero counts do not mean that no studies exist."}</p> : null}

    <section className="intel-stats">
      <div><span>{fa ? "مطالعات دارای محل اجرا در ایران" : "Studies with an Iran site"}</span><strong>{nf.format(studies.length)}</strong></div>
      <div><span>{fa ? "مطالعات با وضعیت فعال/در حال جذب" : "Active / recruiting status"}</span><strong>{nf.format(activeCount)}</strong></div>
      <div><span>{fa ? "حامیان نام‌گذاری‌شده" : "Named lead sponsors"}</span><strong>{nf.format(sponsors.length)}</strong></div>
      <div><span>{fa ? "اندیکاسیون‌های ثبت‌شده" : "Reported conditions"}</span><strong>{nf.format(conditions.size)}</strong></div>
    </section>

    <IranOpportunityRadar studies={studies} fa={fa} />

    <IranIndustryRegistry fa={fa} />

    <IranActorComparator fa={fa} />

    <IranBuyerDueDiligence fa={fa} />

    <section className="intel-section-head">
      <div><p className="eyebrow">IRAN PIPELINE RADAR</p><h2>{fa ? "تصویر توسعه بالینی" : "Clinical development snapshot"}</h2></div>
      <span>{fa ? "بر پایه رکوردهای دارای محل مطالعه در ایران" : "Based on records listing an Iranian study location"}</span>
    </section>

    <div className="company-grid">
      <article className="company-card">
        <p className="eyebrow">{fa ? "فناوری‌های شناسایی‌شده" : "IDENTIFIED MODALITIES"}</p>
        {topModalities.length ? topModalities.map(([name,count]) => <div key={name} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"8px 0",borderBottom:"1px solid rgba(148,163,184,.13)"}}><b>{name}</b><span>{nf.format(count)}</span></div>) : <p>{fa ? "پس از اجرای گردآورنده ایران، داده‌ها نمایش داده می‌شوند." : "Modality tags will appear after the Iran-focused collector run."}</p>}
      </article>
      <article className="company-card">
        <p className="eyebrow">{fa ? "اندیکاسیون‌های پرتکرار" : "MOST REPORTED CONDITIONS"}</p>
        {topConditions.length ? topConditions.map(([name,count]) => <div key={name} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"8px 0",borderBottom:"1px solid rgba(148,163,184,.13)"}}><b>{name}</b><span>{nf.format(count)}</span></div>) : <p>{fa ? "هنوز اندیکاسیونی در رکوردهای ایران ثبت نشده است." : "No condition data is available in the Iran records yet."}</p>}
      </article>
    </div>

    <section className="intel-section-head">
      <div><p className="eyebrow">SPONSOR LANDSCAPE</p><h2>{fa ? "حامیان مطالعات ثبت‌شده" : "Sponsors of indexed studies"}</h2></div>
      <span>{fa ? "حامی مطالعه لزوماً مالک محصول نیست" : "Study sponsorship does not establish product ownership"}</span>
    </section>
    {sponsors.length ? <section className="company-grid">{sponsors.map((name) => {
      const rows = studies.filter(s => s.company?.trim() === name);
      return <article className="company-card" key={name}>
        <h3>{name}</h3>
        <div className="company-metrics"><span><b>{nf.format(rows.length)}</b>{fa ? " مطالعه" : " studies"}</span><span><b>{nf.format(rows.filter(s=>s.trial_status && active.has(s.trial_status.toUpperCase())).length)}</b>{fa ? " فعال/در حال جذب" : " active/recruiting"}</span></div>
        <p className="company-latest">{rows.slice(0,2).map(s=>s.title_en).join(" · ")}</p>
      </article>;
    })}</section> : <div className="intel-empty">{!result.available ? (fa ? "داده‌ها موقتاً در دسترس نیستند؛ لطفاً بعداً دوباره بررسی کنید." : "Study data is temporarily unavailable; please check again later.") : (fa ? "در جست‌وجوی فعلی رکوردی با محل اجرای ایران یافت نشد." : "No Iran-located records were returned by the current registry search.")}</div>}

    <section className="intel-section-head">
      <div><p className="eyebrow">SOURCE-LINKED RECORDS</p><h2>{fa ? "مطالعات بالینی ایران" : "Iran-based clinical studies"}</h2></div>
      <span>{nf.format(studies.length)} {fa ? "رکورد" : "records"}</span>
    </section>
    {studies.length ? <section className="company-grid">{studies.slice(0,80).map(study=><article className="company-card" key={study.external_id || study.id}>
      <div className="company-card-top"><span className="company-rank">{label(study.trial_phase, fa ? "فاز گزارش نشده" : "Phase not reported")}</span><span className="company-arrow">↗</span></div>
      <h3>{study.title_en}</h3>
      <div className="company-metrics"><span><b>{label(study.trial_status, fa ? "نامشخص" : "Not reported")}</b></span><span><b>{label(study.company, fa ? "حامی نامشخص" : "Sponsor not reported")}</b></span></div>
      <p className="company-latest">{(study.conditions ?? []).slice(0,4).join(" · ") || (fa ? "اندیکاسیون گزارش نشده" : "No condition reported")}</p>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginTop:10}}>
        <span className="company-count">{study.external_id || "Registry ID unavailable"}</span>
        <a className="back-link" href={study.original_url} target="_blank" rel="noreferrer">{fa ? "منبع رسمی ↗" : "Official source ↗"}</a>
      </div>
    </article>)}</section> : null}

    <section className="intel-section-head">
      <div><p className="eyebrow">NATIONAL INDUSTRY BASELINE</p><h2>{fa ? "خط مبنای اکوسیستم مهندسی بافت ایران" : "Iran tissue-engineering ecosystem baseline"}</h2></div>
      <span>{fa ? "دامنه گسترده‌تر از سلول‌درمانی خالص" : "Broader than cell therapy alone"}</span>
    </section>
    <section className="intel-stats">
      <div><span>{fa ? "مجموع مجموعه‌های شناسایی‌شده" : "Entities identified"}</span><strong>56</strong></div>
      <div><span>{fa ? "شرکت‌های تجاری" : "Commercial enterprises"}</span><strong>29</strong></div>
      <div><span>{fa ? "ارائه‌دهندگان خدمات" : "Service providers"}</span><strong>17</strong></div>
      <div><span>{fa ? "مجموعه‌های پژوهشی" : "Research institutions"}</span><strong>10</strong></div>
    </section>
    <div className="intel-empty">
      {fa
        ? "تحلیل منتشرشده تا سال ۲۰۲۴ نشان می‌دهد ۶۴٪ مجموعه‌های بررسی‌شده در تهران مستقر بوده‌اند. محصولات مبتنی بر سلول حدود ۱۲٪ از سبد محصولات تجاری را تشکیل می‌دادند، در حالی که ۳۸٪ فعالیت‌های پژوهشی بر آن‌ها متمرکز بود. این تفاوت می‌تواند نشانه فاصله میان ظرفیت پژوهش و تجاری‌سازی باشد؛ نه اندازه بازار یا اثبات تقاضای تجاری."
        : "A review covering data through 2024 found 64% of identified entities headquartered in Tehran. Cell-based products represented about 12% of commercial offerings, while 38% of ongoing research focused on them. This may indicate a research-to-commercialization gap; it is not a market-size estimate or proof of commercial demand."}
      {" "}<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11992919/" target="_blank" rel="noreferrer">{fa ? "منبع پژوهشی و فهرست مجموعه‌ها ↗" : "Research source and entity inventory ↗"}</a>
    </div>

    <section className="intel-section-head">
      <div><p className="eyebrow">REGULATORY & PRODUCT INTELLIGENCE</p><h2>{fa ? "محصولات سلولی گزارش‌شده در مسیر مجوز" : "Cell products reported in the authorization pathway"}</h2></div>
      <span>{fa ? "شواهد منتشرشده؛ نه فهرست زنده مجوزها" : "Published evidence, not a live authorization register"}</span>
    </section>
    <section className="company-grid">
      {[
        {name:"RenuDermCell",cell:fa?"فیبروبلاست درمال اتولوگ":"Autologous dermal fibroblasts",timeline:fa?"مجوز و GMP: ۲۰۱۸":"IFDA authorization / GMP: 2018"},
        {name:"MesestroCell",cell:fa?"سلول‌های استرومایی مزانشیمی مشتق از مغز استخوان اتولوگ":"Autologous bone-marrow-derived MSCs",year:"2018"},
        {name:"ReColorCell",cell:fa?"ملانوسیت–کراتینوسیت اتولوگ":"Autologous melanocyte–keratinocyte cells",timeline:fa?"مجوز و GMP: ۲۰۱۸؛ ثبت در IDL: ۲۰۲۱":"IFDA authorization / GMP: 2018; IDL listing: 2021"},
        {name:"WhartoCell",cell:fa?"سلول‌های مزانشیمی آلوژنیک مشتق از ژله وارتون بند ناف":"Allogeneic Wharton's jelly-derived MSCs",timeline:fa?"مجوز و GMP: ۲۰۲۰":"IFDA authorization / GMP: 2020"},
      ].map(product=><article className="company-card" key={product.name}>
        <p className="eyebrow">{fa ? "محصول سلولی" : "CELL-BASED PRODUCT"}</p>
        <h3>{product.name}</h3>
        <p className="company-latest">{product.cell}</p>
        <div className="company-metrics"><span><b>{product.timeline}</b></span><span>Cell Tech Pharmed</span></div>
      </article>)}
    </section>
    <p className="intel-disclaimer">{fa
      ? "مقاله داوری‌شده ۲۰۲۳ چهار محصول را به‌عنوان محصولات دارای مجوز IFDA و گواهی GMP گزارش کرده و ثبت ReColorCell در دسامبر ۲۰۲۱ را شرح می‌دهد. این اطلاعات تاریخی است؛ وضعیت فعلی مجوز، تولید و عرضه باید از IFDA و سازنده استعلام شود."
      : "A 2023 peer-reviewed paper reported four products as IFDA-authorized and GMP-certified, and described ReColorCell's December 2021 listing. This is historical evidence; current authorization, manufacturing and marketing status must be reconfirmed with IFDA and the manufacturer."}
      {" "}<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10105295/" target="_blank" rel="noreferrer">{fa ? "مشاهده مقاله منبع ↗" : "Read source paper ↗"}</a>
    </p>
    <p className="intel-disclaimer">{fa
      ? "منابع علمی به چارچوب‌های ملی درباره ساخت سلول‌درمانی، کنترل کیفیت، حمل‌ونقل، ذخیره‌سازی و ردیابی اشاره می‌کنند. برای تصمیم حقوقی یا ثبت محصول، متن جاری و ابلاغ‌شده مقررات را از مرجع رسمی دریافت کنید."
      : "Published literature describes national guidance on cell manufacturing, quality control, transport, storage and traceability. For legal or registration decisions, obtain the current promulgated rules from the competent authority."}
      {" "}<a href="https://pubmed.ncbi.nlm.nih.gov/28846019/" target="_blank" rel="noreferrer">{fa ? "مقاله دستورالعمل ساخت سلول‌درمانی (۲۰۱۷) ↗" : "Cell therapy manufacturing guideline paper (2017) ↗"}</a>
    </p>

    <p className="intel-disclaimer">{fa
      ? "روش‌شناسی: رکوردها از ClinicalTrials.gov و بر اساس درج ایران در مکان اجرای مطالعه بازیابی می‌شوند. پوشش به جست‌وجو و داده‌های ثبت‌شده وابسته است و لزوماً همه مطالعات IRCT یا پروژه‌های داخلی را شامل نمی‌شود. وضعیت مطالعه و اطلاعات آن باید در منبع اصلی بررسی شود. این داشبورد شاخص سهم بازار، تأیید درمان یا اثربخشی بالینی نیست."
      : "Methodology: records are retrieved from ClinicalTrials.gov when Iran is listed as a study location. Coverage depends on registry indexing and does not necessarily include all IRCT-only or domestic projects. Verify status and details at the source. This dashboard is not a market-share measure, regulatory approval, or evidence of clinical efficacy."}</p>
    <p className="intel-disclaimer"><a href="https://clinicaltrials.gov/search?locStr=Iran&aggFilters=studyType:INT" target="_blank" rel="noreferrer">{fa ? "جست‌وجوی مستقیم در ClinicalTrials.gov ↗" : "Open Iran registry search ↗"}</a>{" · "}<a href="https://www.irct.ir/" target="_blank" rel="noreferrer">{fa ? "سامانه ثبت کارآزمایی بالینی ایران (IRCT) ↗" : "Iranian Registry of Clinical Trials (IRCT) ↗"}</a></p>
  </main>;
}
