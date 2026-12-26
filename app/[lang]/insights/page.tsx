import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getItems } from "@/lib/db";
import { searchLiterature } from "@/lib/literature-intelligence";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";
import { isHighSignalCgtFinding } from "@/lib/cgt-relevance.mjs";

export const revalidate = 900;
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

type Finding = {
  key: string; title: string; summary: string; url: string; source: string;
  date: string | null; kind: "trial" | "research" | "regulatory" | "industry";
  organization: string | null; phase: string | null; evidence: string;
};

function kindLabel(kind: Finding["kind"], fa: boolean) {
  const labels = {
    trial: fa ? "پیشرفت بالینی / رجیستری" : "Clinical development / registry",
    research: fa ? "پژوهش علمی" : "Scientific research",
    regulatory: fa ? "رگولاتوری / محصول" : "Regulatory / product",
    industry: fa ? "تحول صنعتی" : "Industry development",
  };
  return labels[kind];
}
function dateLabel(value: string | null, fa: boolean) {
  if (!value || Number.isNaN(new Date(value).getTime())) return fa ? "تاریخ اعلام نشده" : "Date not supplied";
  return new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(value));
}
function cleanSummary(value: string | null | undefined) {
  return (value || "")
    .replace(/\\\\+\*/g, "*")
    .replace(/\\\*/g, "*")
    .replace(/\\_/g, "_")
    .replace(/\\`/g, "`")
    .replace(/\\\\/g, "\\")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sourceTier(tags: string[] | null | undefined, fa: boolean) {
  if (tags?.includes("evidence-tier:primary")) return fa ? "منبع اولیه" : "Primary source";
  if (tags?.includes("evidence-tier:research")) return fa ? "منبع پژوهشی" : "Research source";
  if (tags?.includes("evidence-tier:secondary")) return fa ? "منبع ثانویه؛ نیازمند بررسی" : "Secondary source · verify";
  return fa ? "سطح منبع نیازمند بررسی" : "Source tier not classified";
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "نبض تازه‌های سلول‌درمانی و ژن‌درمانی | PCELL" : "Latest Cell & Gene Therapy Findings | PCELL",
    description: fa
      ? "گزیده‌ای منبع‌محور از تازه‌های پژوهشی، کارآزمایی‌های بالینی و تحولات رگولاتوری سلول‌درمانی و ژن‌درمانی؛ همراه با مسیر مشارکت مراکز تخصصی."
      : "A source-linked discovery stream for cell and gene therapy research, clinical trials and regulatory developments, with pathways for specialist centres to participate.",
    alternates: { canonical: `/${lang}/insights`, languages: { fa: "/fa/insights", en: "/en/insights" } },
  };
}

export default async function LatestFindings({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const indexed = (await getItems(undefined, 80)).filter((item) => isHighSignalCgtFinding(item));
  let findings: Finding[] = indexed.map((item) => {
    const tags = item.tags || [];
    const regulatory = tags.some((tag) => ["fda", "ema", "licensed-product", "article-57", "regulatory-decision"].includes(tag));
    const kind: Finding["kind"] = regulatory ? "regulatory"
      : item.source_type === "clinical_trial" ? "trial"
      : ["journal", "research", "preprint"].includes(item.source_type) ? "research" : "industry";
    return {
      key: `db-${item.id}`,
      title: fa && item.title_fa ? item.title_fa : item.title_en,
      summary: cleanSummary(fa && item.summary_fa ? item.summary_fa : item.summary_en),
      url: item.original_url, source: item.source_name || item.source_type,
      date: item.published_at, kind, organization: item.company, phase: item.trial_phase,
      evidence: sourceTier(tags, fa),
    };
  });

  let liveAvailable = false;
  if (findings.length === 0) {
    const [cellTrials, geneTrials, cellPapers, genePapers] = await Promise.allSettled([
      searchTrialIntelligence("cell therapy", "", 10),
      searchTrialIntelligence("gene therapy", "", 10),
      searchLiterature("cell therapy", 10),
      searchLiterature("gene therapy", 10),
    ]);
    const trialResults = [
      ...(cellTrials.status === "fulfilled" && cellTrials.value.available ? cellTrials.value.trials : []),
      ...(geneTrials.status === "fulfilled" && geneTrials.value.available ? geneTrials.value.trials : []),
    ];
    const works = [
      ...(cellPapers.status === "fulfilled" ? cellPapers.value.works : []),
      ...(genePapers.status === "fulfilled" ? genePapers.value.works : []),
    ];
    const verifiedTrials = trialResults.filter((trial) => isHighSignalCgtFinding({
      title_en: trial.title_en, summary_en: trial.summary_en, source_type: "clinical_trial",
      source_name: "ClinicalTrials.gov", original_url: trial.original_url, published_at: trial.published_at,
    }));
    const verifiedWorks = works.filter((work) => isHighSignalCgtFinding({
      title: work.title, abstract: work.abstract, source_type: "research", source: work.source,
      url: work.url, publicationDate: work.publicationDate,
    }));
    liveAvailable = verifiedTrials.length + verifiedWorks.length > 0;
    const seen = new Set<string>();
    findings = [
      ...verifiedTrials.map((trial): Finding => ({
        key: `trial-${trial.external_id}`, title: trial.title_en,
        summary: cleanSummary(trial.summary_en), url: trial.original_url,
        source: "ClinicalTrials.gov", date: trial.published_at,
        kind: "trial", organization: trial.company, phase: trial.trial_phase,
        evidence: fa ? "رجیستری رسمی کارآزمایی" : "Official trial registry",
      })),
      ...verifiedWorks.map((work): Finding => ({
        key: `work-${work.doi || work.id}`, title: work.title,
        summary: cleanSummary(work.abstract), url: work.url, source: work.source,
        date: work.publicationDate, kind: "research", organization: work.journal,
        phase: null, evidence: fa ? "نمایه پژوهشی؛ بررسی مقاله اصلی" : "Research index · verify full paper",
      })),
    ].filter((item) => {
      const identity = item.url || item.key;
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    });
  }

  findings.sort((a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0));
  const shown = findings.slice(0, 24);
  return (
    <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
      <header className="intel-header">
        <div>
          <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد PCELL" : "PCELL dashboard"}</Link>
          <p className="eyebrow">PCELL / THE LATEST IN CGT</p>
          <h1>{fa ? "نبض تازه‌های سلول‌درمانی و ژن‌درمانی" : "The Latest in Cell & Gene Therapy"}</h1>
          <p className="intel-sub">{fa
            ? "گزیده‌ای از شواهد و تحولات تازه برای پژوهشگران، مراکز درمانی، شرکت‌ها و همکاران صنعتی؛ هر مورد با پیوند به منبع اصلی."
            : "A source-linked discovery stream for researchers, clinical centres, companies and industry partners."}</p>
        </div>
        <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/insights`}>{fa ? "English" : "فارسی"}</Link>
      </header>

      <section className="intel-stats">
        <div><span>{fa ? "یافته‌های نمایش‌داده‌شده" : "Findings displayed"}</span><strong>{shown.length}</strong></div>
        <div><span>{fa ? "کارآزمایی‌های بالینی" : "Clinical registry records"}</span><strong>{shown.filter((x) => x.kind === "trial").length}</strong></div>
        <div><span>{fa ? "مقالات و شواهد پژوهشی" : "Research records"}</span><strong>{shown.filter((x) => x.kind === "research").length}</strong></div>
      </section>

      <section className="intel-record" style={{ marginBottom: 22 }}>
        <div className="intel-record-meta"><span>{fa ? "چطور این صفحه را بخوانیم؟" : "HOW TO READ THIS STREAM"}</span><span>{liveAvailable ? (fa ? "نمای زنده جایگزین" : "Live fallback view") : (fa ? "نمایه PCELL" : "PCELL index view")}</span></div>
        <p>{fa
          ? "این بخش ابزار کشف و پیگیری است، نه توصیه درمانی یا رتبه‌بندی اثربخشی. تاریخ، نوع منبع و وضعیت هر رکورد را در مرجع اصلی بررسی کنید؛ ثبت یک مطالعه به معنی اثبات نتیجه یا تأیید محصول نیست."
          : "This is a discovery and monitoring view, not treatment advice or an efficacy ranking. Verify dates, source type and status at the original record; a registered study does not establish a positive result or product approval."}</p>
      </section>

      {shown.length ? <section className="company-grid">
        {shown.map((item) => (
          <article className="intel-record" key={item.key}>
            <div className="intel-record-meta"><span>{kindLabel(item.kind, fa)}</span><time>{dateLabel(item.date, fa)}</time></div>
            <h3 dir="auto"><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
            {item.summary && <p dir="auto">{item.summary.length > 420 ? item.summary.slice(0, 420) + "…" : item.summary}</p>}
            <p className="intel-sub" dir="auto">{[item.organization, item.phase].filter(Boolean).join(" · ")}</p>
            <div className="feed-source"><span dir="auto">{item.source}</span><span dir="auto">{item.evidence}</span></div>
            <p><a href={item.url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده منبع اصلی ↗" : "Open original source ↗"}</a></p>
          </article>
        ))}
      </section> : <div className="intel-empty">{fa ? "در حال حاضر منبع زنده‌ای پاسخ نداد. لطفاً کمی بعد دوباره بررسی کنید." : "No source returned records at this moment. Please check again shortly."}</div>}

      <section className="intel-record" style={{ marginTop: 30, padding: 26 }}>
        <p className="eyebrow">BUILD THE NEXT CHAPTER TOGETHER</p>
        <h2>{fa ? "دانش و ظرفیت مرکز شما می‌تواند بخشی از این شبکه باشد" : "Make your centre part of the global conversation"}</h2>
        <p>{fa
          ? "PCELL به دنبال ارتباط حرفه‌ای با مراکز سلول‌درمانی و ژن‌درمانی، گروه‌های پژوهشی، تولیدکنندگان و متخصصان است؛ برای معرفی توانمندی‌ها، تبادل دانش، شناسایی فرصت‌های پژوهشی و شکل‌دادن به همکاری‌های معتبر."
          : "PCELL welcomes professional connections with cell and gene therapy centres, research groups, manufacturers and specialists to showcase capabilities, exchange knowledge, identify research opportunities and develop credible collaborations."}</p>
        <div className="phase-strip" style={{ marginTop: 18 }}>
          <div><b>01</b><span>{fa ? "معرفی مرکز و توانمندی‌ها" : "Showcase centre capabilities"}</span></div>
          <div><b>02</b><span>{fa ? "همکاری علمی و تبادل دانش" : "Scientific exchange"}</span></div>
          <div><b>03</b><span>{fa ? "فرصت‌های مشترک پژوهش و صنعت" : "Research & industry opportunities"}</span></div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
          <Link className="intel-lang" href={`/${lang}/partners`}>{fa ? "معرفی مرکز و آغاز همکاری" : "Introduce your centre"} ↗</Link>
          <Link className="intel-lang" href={`/${lang}/research-development`}>{fa ? "هاب توسعه و اعتبارسنجی پژوهش" : "Research collaboration hub"} ↗</Link>
        </div>
      </section>
      <p className="intel-disclaimer">{fa
        ? "PCELL پوشش کامل جهانی را ادعا نمی‌کند. تازگی داده به زمان انتشار یا به‌روزرسانی منبع وابسته است و هرگونه همکاری پس از بررسی و توافق طرفین تعریف می‌شود."
        : "PCELL does not claim exhaustive global coverage. Data freshness depends on source publication or update dates; any collaboration is subject to review and mutual agreement."}</p>
    </main>
  );
}
