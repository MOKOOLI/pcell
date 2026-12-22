import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getPipelineStudies } from "@/lib/intelligence";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

const categories = [
  { key: "aav", en: "AAV vectors", fa: "ناقل‌های AAV", pattern: /\b(aav|adeno[- ]associated virus|adenoassociated virus)\b/i, noteEn: "AAV-based in-vivo gene delivery signals.", noteFa: "سیگنال‌های انتقال ژن درون‌تنی مبتنی بر AAV." },
  { key: "viral", en: "Lentiviral & retroviral vectors", fa: "ناقل‌های لنتی‌ویروسی و رتروویروسی", pattern: /\b(lenti[- ]?viral|retro[- ]?viral|lentivirus|retrovirus|gamma[- ]retroviral)\b/i, noteEn: "Integrating viral-vector and ex-vivo engineering signals.", noteFa: "سیگنال‌های ناقل ویروسی ادغام‌شونده و مهندسی برون‌تنی." },
  { key: "nonviral", en: "Non-viral delivery", fa: "انتقال غیرویروسی", pattern: /\b(non[- ]viral|lipid nanoparticle|\blnp\b|electroporation|transposon|piggybac|sleeping beauty|polymer nanoparticle)\b/i, noteEn: "Non-viral nucleic-acid and gene-transfer approaches.", noteFa: "روش‌های غیرویروسی انتقال اسید نوکلئیک و ژن." },
  { key: "editing", en: "Genome editing", fa: "ویرایش ژنوم", pattern: /\b(crispr|cas9|base editing|prime editing|gene editing|genome editing|talen|zfn|zinc finger nuclease)\b/i, noteEn: "Genome editing technologies mentioned in indexed trial records.", noteFa: "فناوری‌های ویرایش ژنوم ذکرشده در رکوردهای ایندکس‌شده کارآزمایی." }
] as const;


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/delivery", titleFa: "فناوری‌های انتقال ژن و سامانه‌های رسانش | PCELL", titleEn: "Gene Delivery Technologies & Platforms | PCELL", descriptionFa: "سامانه‌های انتقال ژن، ناقل‌های ویروسی و غیرویروسی و فناوری‌های رسانش مرتبط با درمان‌های ژنی را بررسی کنید.", descriptionEn: "Explore viral and non-viral vectors, gene delivery platforms and technologies relevant to gene therapy." });
}

export default async function DeliveryIntelligence({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ technology?: string }>;
}) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const sp = await searchParams;
  const studies = await getPipelineStudies();
  const classified = studies.map((study) => {
    const text = [study.title_en, study.summary_en || "", ...(study.tags || [])].join(" ");
    const matches = categories.filter((item) => item.pattern.test(text));
    return { ...study, categories: matches.map((item) => item.key) };
  });
  const selected = (categories.find((item) => item.key === sp.technology)?.key ?? "all") as (typeof categories)[number]["key"] | "all";
  const filtered = selected === "all" ? classified.filter((item) => item.categories.length) : classified.filter((item) => item.categories.includes(selected));
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/cgt`}>← {fa ? "مرکز هوشمندی CGT" : "CGT intelligence hub"}</Link>
        <p className="eyebrow">PCELL / GENE DELIVERY TECHNOLOGY</p>
        <h1>{fa ? "هوشمندی فناوری‌های انتقال ژن" : "Gene Delivery Technology Intelligence"}</h1>
        <p className="intel-sub">{fa
          ? "مرور سیگنال‌های ناقل‌های ویروسی و غیرویروسی و فناوری‌های ویرایش ژنوم در رکوردهای کارآزمایی ایندکس‌شده PCELL."
          : "Explore viral and non-viral delivery and genome-editing signals found in PCELL-indexed clinical trial records."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/delivery`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="intel-stats">
      <div><span>{fa ? "کل رکوردهای بررسی‌شده" : "Indexed trial records reviewed"}</span><strong>{nf.format(studies.length)}</strong></div>
      <div><span>{fa ? "رکوردهای دارای سیگنال انتقال ژن" : "Records with delivery signals"}</span><strong>{nf.format(classified.filter((item) => item.categories.length).length)}</strong></div>
      <div><span>{fa ? "دسته‌های فناوری" : "Technology categories"}</span><strong>04</strong></div>
    </section>
    <div className="trial-intel-grid" style={{ marginTop: 22 }}>
      {categories.map((item) => {
        const count = classified.filter((study) => study.categories.includes(item.key)).length;
        const active = selected === item.key;
        return <Link key={item.key} href={`/${lang}/delivery?technology=${item.key}`} className="intel-record" style={{ textDecoration: "none", borderColor: active ? "var(--accent, #42bfa8)" : undefined }}>
          <div className="intel-record-meta"><span>{fa ? "فناوری انتقال" : "Delivery technology"}</span><strong>{nf.format(count)}</strong></div>
          <h2>{fa ? item.fa : item.en}</h2>
          <p>{fa ? item.noteFa : item.noteEn}</p>
          <span>{fa ? "مشاهده رکوردها" : "View matching records"} ↗</span>
        </Link>;
      })}
    </div>
    <div className="intel-section-head" style={{ marginTop: 28 }}>
      <div><p className="eyebrow">MATCHED TRIAL RECORDS</p><h2>{fa ? "رکوردهای منطبق" : "Matching records"}</h2></div>
      <span>{fa ? "حداکثر ۱۰۰ رکورد" : "Up to 100 records"}</span>
    </div>
    <p><Link href={`/${lang}/delivery`}>{fa ? "نمایش همه فناوری‌ها" : "Show all technologies"}</Link></p>
    {filtered.length ? filtered.slice(0, 100).map((study) => <article className="intel-record" key={study.id}>
      <div className="intel-record-meta"><span>{study.trial_phase || (fa ? "فاز مشخص نشده" : "Phase not specified")}</span>{study.published_at && <time>{fmt.format(new Date(study.published_at))}</time>}</div>
      <h3><a href={study.original_url} target="_blank" rel="noopener noreferrer">{study.title_en}</a></h3>
      <p>{study.company || (fa ? "حامی در منبع گزارش نشده" : "Sponsor not reported")} · {study.trial_status || (fa ? "وضعیت مشخص نشده" : "Status not specified")}</p>
      <div className="pipeline-meta">{study.categories.map((key) => {
        const category = categories.find((item) => item.key === key)!;
        return <span key={key}>{fa ? category.fa : category.en}</span>;
      })}</div>
      {study.summary_en && <p>{study.summary_en.slice(0, 320)}{study.summary_en.length > 320 ? "…" : ""}</p>}
    </article>) : <div className="intel-empty">{fa ? "در رکوردهای فعلی سیگنال منطبقی پیدا نشد. این به معنی نبود فعالیت جهانی نیست." : "No matching signal was found in the current indexed records. This does not imply absence of global activity."}</div>}
    <p className="intel-disclaimer">{fa
      ? "این دسته‌بندی بر اساس واژه‌های صریح در عنوان، خلاصه و برچسب‌های رکوردهای کارآزمایی انجام می‌شود؛ نتایج، طبقه‌بندی قطعی فناوری یا ارزیابی کیفیت ناقل نیستند و ممکن است مواردی را از دست بدهند یا هم‌پوشانی داشته باشند."
      : "Classification uses explicit terms in trial titles, summaries and tags. It is not a definitive vector classification or quality assessment; records may be missed or overlap across categories."}</p>
  </main>;
}
