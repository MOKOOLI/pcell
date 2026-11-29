import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getPipelineStudies } from "@/lib/intelligence";

export const revalidate = 600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
export default async function Pipeline({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const studies=await getPipelineStudies();const phases=new Map<string,number>();
 for(const s of studies){const p=s.trial_phase||"Not specified";phases.set(p,(phases.get(p)||0)+1);}
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / PIPELINE INTELLIGENCE</p><h1>{fa?"رصد خط توسعه بالینی":"Clinical Development Pipeline"}</h1><p className="intel-sub">{fa?"نمای تجمیعی مطالعات بالینی مرتبط با سلول‌درمانی از ClinicalTrials.gov":"An evidence feed of cell-therapy-related clinical studies indexed from ClinicalTrials.gov."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/pipeline`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"مطالعات نمایش‌داده‌شده":"Studies shown"}</span><strong>{studies.length}</strong></div><div><span>{fa?"فازهای گزارش‌شده":"Reported phases"}</span><strong>{phases.size}</strong></div><div><span>{fa?"شرکت‌ها/حامیان":"Sponsors named"}</span><strong>{new Set(studies.map(s=>s.company).filter(Boolean)).size}</strong></div></section>
  <div className="phase-strip">{Array.from(phases.entries()).sort((a,b)=>a[0].localeCompare(b[0])).map(([phase,count])=><div key={phase}><b>{count}</b><span>{phase}</span></div>)}</div>
  <div className="intel-section-head"><div><p className="eyebrow">CLINICALTRIALS.GOV</p><h2>{fa?"مطالعات اخیر":"Recent indexed studies"}</h2></div><span>{fa?"حداکثر ۱۰۰ رکورد":"Up to 100 records"}</span></div>
  {studies.length===0?<div className="intel-empty">{fa?"هنوز مطالعه‌ای گردآوری نشده است.":"No trial records indexed yet."}</div>:studies.map(s=><article className="intel-record" key={s.id}><div className="intel-record-meta"><span>{s.trial_phase||"PHASE NOT SPECIFIED"}</span>{s.published_at&&<time>{fmt.format(new Date(s.published_at))}</time>}</div><h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3><p>{s.company|| (fa?"حامی مالی در منبع مشخص نشده":"Sponsor not specified")}</p>{s.summary_en&&<p>{s.summary_en.slice(0,320)}…</p>}</article>)}
  <p className="intel-disclaimer">{fa?"این فهرست بر اساس مطالعات گردآوری‌شده است و لزوماً همه کارآزمایی‌های جهان را پوشش نمی‌دهد.":"This is an indexed subset, not an exhaustive census of all global trials."}</p>
 </main>;
}
