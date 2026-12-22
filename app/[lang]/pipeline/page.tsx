import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getPipelineStudiesWithStatus } from "@/lib/intelligence";

export const revalidate = 600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}

type Relevance = "direct" | "associated" | "peripheral";
type Filters = { relevance?: string };
const directPattern = /\b(car[ -]?t|tcr[ -]?t|tils?|tumou?r infiltrating lymphocytes?|nk cells?|natural killer cells?|nkt cells?|mesenchymal (stem|stromal) cells?|mscs?|adoptive cell therap(y|ies)|engineered (t|immune) cells?|cell therap(y|ies)|cell[- ]based therap(y|ies)|cellular therap(y|ies)|gene[- ]modified cells?)\b/i;
const associatedPattern = /\b(hsct|hematopoietic stem (cell )?transplant|haematopoietic stem (cell )?transplant|bone marrow transplant|hematopoietic stem and progenitor|graft[- ]versus[- ]host|gvhd|allogeneic stem cell transplant|autologous stem cell transplant|stem cell transplant)\b/i;

function classifyRelevance(title: string, summary: string | null): Relevance {
  const text = `${title || ""} ${summary || ""}`;
  if (directPattern.test(text)) return "direct";
  if (associatedPattern.test(text)) return "associated";
  return "peripheral";
}
function extractMeta(summary: string | null, label: string): string | null {
  if (!summary) return null;
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = summary.match(new RegExp(`(?:^|\\s\\|\\s)${escaped}:\\s*([^|]+)`, "i"));
  return match?.[1]?.trim() || null;
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/pipeline", titleFa: "خط توسعه بالینی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Clinical Pipeline | PCELL", descriptionFa: "مطالعات بالینی، مراحل توسعه، حامیان و مسیر پیشرفت درمان‌های سلولی و ژنی را مرور کنید.", descriptionEn: "Explore clinical studies, development phases, sponsors and progress across cell and gene therapy." });
}

export default async function Pipeline({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Filters>}){
 const {lang}=await params;
 if(!langs.includes(lang as Lang))notFound();
 const fa=lang==="fa";
 const query=await searchParams;
 const selected=["direct","associated","peripheral"].includes(query.relevance||"")?query.relevance as Relevance:"relevant";
 const pipelineResult=await getPipelineStudiesWithStatus();
 const allStudies=pipelineResult.studies;
 const classified=allStudies.map(study=>({...study,relevance:classifyRelevance(study.title_en,study.summary_en)}));
 const relevant=classified.filter(s=>s.relevance!=="peripheral");
 const filteredStudies=selected==="relevant"?relevant:classified.filter(s=>s.relevance===selected);
 const studies=filteredStudies.slice(0,100);
 const counts={direct:classified.filter(s=>s.relevance==="direct").length,associated:classified.filter(s=>s.relevance==="associated").length,peripheral:classified.filter(s=>s.relevance==="peripheral").length};
 const phases=new Map<string,number>();
 for(const s of studies){const p=s.trial_phase||"Not specified";phases.set(p,(phases.get(p)||0)+1);}
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const labels=fa?{relevant:"مطالعات مرتبط",direct:"سلول‌درمانی مستقیم",associated:"مرتبط با پیوند سلولی",peripheral:"موارد پیرامونی"}:{relevant:"Relevant studies",direct:"Direct cell therapy",associated:"Cell-therapy-associated",peripheral:"Peripheral / excluded"};
 const phaseNames=Array.from(phases.entries()).sort((a,b)=>a[0].localeCompare(b[0]));
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / PIPELINE INTELLIGENCE</p><h1>{fa?"رصد خط توسعه بالینی":"Clinical Development Pipeline"}</h1><p className="intel-sub">{fa?"مطالعات ClinicalTrials.gov بر اساس ارتباط شواهد با سلول‌درمانی دسته‌بندی شده‌اند؛ مطالعات مستقیم از مطالعات مرتبط با پیوند و موارد پیرامونی تفکیک می‌شوند.":"ClinicalTrials.gov records are relevance-classified to distinguish direct cell-therapy studies from transplant-associated and peripheral records."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/pipeline`}>{fa?"English":"فارسی"}</Link></header>
  {!pipelineResult.available&&<p className="intel-disclaimer" role="status">{fa?"داده خط توسعه بالینی فعلاً در دسترس نیست؛ این وضعیت به معنی صفر بودن مطالعات جهانی نیست.":"Pipeline data is temporarily unavailable; this does not mean there are no global studies."}</p>}
  {pipelineResult.registryFallback&&<p className="intel-disclaimer" role="status">{fa?"به‌دلیل اختلال پایگاه داده PCELL، رکوردهای زیر مستقیماً از ClinicalTrials.gov دریافت شده‌اند؛ برچسب‌گذاری و فیلترهای اختصاصی PCELL در این حالت محدود است.":"PCELL database access is unavailable. These records are served directly from ClinicalTrials.gov; PCELL-specific tagging and filters are limited in this mode."}</p>}
  <section className="intel-stats"><div><span>{fa?"کل مطالعات مرتبط ایندکس‌شده":"Relevant indexed records (complete query)"}</span><strong>{relevant.length}</strong></div><div><span>{fa?"سلول‌درمانی مستقیم":"Direct cell therapy"}</span><strong>{counts.direct}</strong></div><div><span>{fa?"مرتبط با پیوند":"Transplant-associated"}</span><strong>{counts.associated}</strong></div></section>
  <div className="pipeline-relevance" aria-label={fa?"فیلتر ارتباط":"Relevance filter"}>
   <form method="get" className="briefing-filters">
    <label>{fa?"سطح ارتباط شواهد":"Evidence relevance"}
     <select name="relevance" defaultValue={selected}>
      <option value="relevant">{labels.relevant} ({relevant.length})</option>
      <option value="direct">{labels.direct} ({counts.direct})</option>
      <option value="associated">{labels.associated} ({counts.associated})</option>
      <option value="peripheral">{labels.peripheral} ({counts.peripheral})</option>
     </select>
    </label>
    <button type="submit">{fa?"اعمال فیلتر":"Apply filter"}</button>
    <Link href={`/${lang}/pipeline`}>{fa?"پاک‌کردن فیلتر":"Clear filter"}</Link>
   </form>
  </div>
  <div className="phase-strip">{phaseNames.map(([phase,count])=><div key={phase}><b>{count}</b><span>{phase}</span></div>)}</div>
  <div className="intel-section-head"><div><p className="eyebrow">CLINICALTRIALS.GOV</p><h2>{fa?"مطالعات فهرست‌شده":"Indexed studies"}</h2></div><span>{fa?"حداکثر ۱۰۰ رکورد از فید گردآوری‌شده":"First 100 records shown; counts cover all indexed records"}</span></div>
  {studies.length===0?<div className="intel-empty">{fa?"مطالعه‌ای در این دسته یافت نشد.":"No studies found in this category."}</div>:studies.map(s=><article className="intel-record" key={s.external_id || s.id}>
   <div className="intel-record-meta"><span>{s.relevance==="direct"?labels.direct:s.relevance==="associated"?labels.associated:labels.peripheral}</span>{s.published_at&&<time>{fmt.format(new Date(s.published_at))}</time>}</div>
   <h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3>
   <p>{s.company||(fa?"حامی مالی در منبع مشخص نشده":"Sponsor not specified")} · {s.trial_phase||"Phase not specified"}</p>
   <div className="pipeline-meta">{[["Status",extractMeta(s.summary_en,"Overall status")],["Study type",extractMeta(s.summary_en,"Study type")],["Enrollment",extractMeta(s.summary_en,"Enrollment")],["Last updated",extractMeta(s.summary_en,"Last updated")]].filter((x):x is [string,string]=>Boolean(x[1])).map(([key,value])=><span key={key}><b>{key}:</b> {value}</span>)}</div>
   {s.summary_en&&<p>{s.summary_en.slice(0,320)}{s.summary_en.length>320?"…":""}</p>}
  </article>)}
  <p className="intel-disclaimer">{fa?"این فهرست زیرمجموعه‌ای از رکوردهای ایندکس‌شده ClinicalTrials.gov است، نه سرشماری کامل همه کارآزمایی‌های جهان. دسته‌بندی ارتباط برای اولویت‌بندی مرور است و جایگزین ارزیابی دستی پروتکل مطالعه نیست.":"This is an indexed subset of ClinicalTrials.gov records, not an exhaustive census of global trials. Relevance labels support triage and do not replace manual protocol review."}</p>
 </main>;
}
