import Link from "next/link";
import { notFound } from "next/navigation";
import { langs,Lang } from "@/lib/i18n";
import { getItemsWithStatus } from "@/lib/db";
import type { Item } from "@/lib/db";

export const revalidate=300;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;if(!langs.includes(lang as Lang))return{};
 const fa=lang==="fa";
 const title=fa?"آخرین دستاوردها و شواهد سلول‌درمانی و ژن‌درمانی | PCELL":"Latest Cell & Gene Therapy Breakthroughs and Evidence | PCELL";
 const description=fa?"مرور تازه‌ترین شواهد پژوهشی، پیشرفت‌های بالینی، محصولات نظارتی، پتنت‌ها و اخبار صنعتی مرتبط با سلول‌درمانی و ژن‌درمانی، همراه با منبع اصلی.":"A source-linked view of recent cell and gene therapy research, clinical progress, regulatory product records, patents and industry developments.";
 return {title,description,alternates:{canonical:`/${lang}/breakthroughs`,languages:{fa:"/fa/breakthroughs",en:"/en/breakthroughs"}}};
}
function date(value:string|null,fa:boolean){return value?new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"}).format(new Date(value)):(fa?"تاریخ ثبت نشده":"Date not reported");}
function RecordList({items,fa,empty}:{items:Item[];fa:boolean;empty:string}) {
 if(!items.length)return <p className="intel-empty">{empty}</p>;
 return <div className="company-grid">{items.slice(0,12).map(item=><article className="intel-record" key={item.id}>
  <p className="eyebrow">{item.source_name||item.source_type} · {date(item.published_at,fa)}</p>
  <h3><a href={item.original_url} target="_blank" rel="noopener noreferrer">{fa&&item.title_fa?item.title_fa:item.title_en}</a></h3>
  <p>{fa&&item.summary_fa?item.summary_fa:item.summary_en||""}</p>
  <p className="intel-sub">{[item.company,item.trial_phase].filter(Boolean).join(" · ")}</p>
  <a href={item.original_url} target="_blank" rel="noopener noreferrer">{fa?"مشاهده منبع اصلی ↗":"Open primary source ↗"}</a>
 </article>)}</div>;
}
export default async function Breakthroughs({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const {items:all,available}=await getItemsWithStatus(undefined,180);
 const products=all.filter(x=>(x.tags||[]).some(t=>["fda","ema","licensed-product","article-57","regulatory-decision"].includes(t)));
 const patents=all.filter(x=>x.source_type==="patent");
 const trials=all.filter(x=>x.source_type==="clinical_trial");
 const research=all.filter(x=>["journal","research","preprint"].includes(x.source_type));
 const industry=all.filter(x=>["news","company"].includes(x.source_type)&&!products.includes(x));
 const used=new Set([...products,...patents,...trials,...research,...industry].map(x=>x.id));
 const other=all.filter(x=>!used.has(x.id));
 const total=all.length;
 const empty=!available?(fa?"اتصال پایگاه داده در دسترس نیست؛ وضعیت رکوردهای این گروه نامشخص است و فهرست خالی به معنی نبود فعالیت نیست.":"The database is unavailable; records in this group are unknown. An empty view does not mean that no activity exists."):(fa?"هنوز رکوردی در این گروه موجود نیست. وضعیت منابع و آخرین اجرای گردآورنده‌ها را بررسی کنید.":"No records are currently available in this group. Check source health and the latest collector runs.");
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / CGT BREAKTHROUGHS</p><h1>{fa?"آخرین دستاوردها و تحولات CGT":"Latest CGT Breakthroughs & Developments"}</h1><p className="intel-sub">{fa?"نمای یکپارچه از مقالات، پیشرفت‌های کارآزمایی، محصولات نظارتی، اختراعات و تحولات صنعتی؛ هر رکورد به منبع اصلی پیوند دارد.":"A unified view of scientific research, clinical progress, regulated products, inventions and industry developments. Every record links to its primary source."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/breakthroughs`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"رکوردهای مرتبط":"CGT records"}</span><strong>{available?total:"—"}</strong></div><div><span>{fa?"محصولات / اطلاعیه‌های نظارتی":"Regulatory products / notices"}</span><strong>{available?products.length:"—"}</strong></div><div><span>{fa?"مطالعات و مقالات":"Trials & research"}</span><strong>{available?trials.length+research.length:"—"}</strong></div></section>
  <section style={{marginTop:26}}><div className="intel-section-head"><div><p className="eyebrow">REGULATORY & APPROVED PRODUCTS</p><h2>{fa?"داروها و محصولات سلولی و ژنی":"Cell & Gene Therapy Products"}</h2><p>{fa?"رکوردهای دارای برچسب منبع نظارتی؛ درج در فهرست به معنی توصیه درمانی نیست.":"Records carrying regulatory-source tags; inclusion is not a treatment recommendation."}</p></div><Link className="intel-lang" href={`/${lang}/products`}>{fa?"فهرست محصولات":"Product registry"} ↗</Link></div><RecordList items={products} fa={fa} empty={empty}/></section>
  <section style={{marginTop:30}}><div className="intel-section-head"><div><p className="eyebrow">CLINICAL DEVELOPMENT</p><h2>{fa?"پیشرفت‌های بالینی و کارآزمایی‌ها":"Clinical progress & trials"}</h2></div><Link className="intel-lang" href={`/${lang}/pipeline`}>{fa?"خط توسعه بالینی":"Clinical pipeline"} ↗</Link></div><RecordList items={trials} fa={fa} empty={empty}/></section>
  <section style={{marginTop:30}}><div className="intel-section-head"><div><p className="eyebrow">SCIENTIFIC EVIDENCE</p><h2>{fa?"مقالات و دستاوردهای پژوهشی":"Research papers & scientific advances"}</h2></div><Link className="intel-lang" href={`/${lang}/literature`}>{fa?"جست‌وجوی مقالات":"Literature search"} ↗</Link></div><RecordList items={research} fa={fa} empty={empty}/></section>
  <section style={{marginTop:30}}><div className="intel-section-head"><div><p className="eyebrow">PATENTS & INVENTIONS</p><h2>{fa?"اختراعات و پتنت‌های سلول‌درمانی و ژن‌درمانی":"Patents & inventions"}</h2></div><Link className="intel-lang" href={`/${lang}/patents`}>{fa?"فهرست پتنت‌ها":"Patent intelligence"} ↗</Link></div><RecordList items={patents} fa={fa} empty={empty}/></section>
  <section style={{marginTop:30}}><div className="intel-section-head"><div><p className="eyebrow">INDUSTRY & COMPANY SIGNALS</p><h2>{fa?"تحولات شرکت‌ها و صنعت":"Industry & company developments"}</h2></div><Link className="intel-lang" href={`/${lang}/radar`}>{fa?"رادار جهانی":"Global radar"} ↗</Link></div><RecordList items={[...industry,...other]} fa={fa} empty={empty}/></section>
  <p className="intel-disclaimer">{fa?"این صفحه یک نمای اکتشافی از داده‌های گردآوری‌شده است؛ تعداد رکوردها برابر با پوشش کامل جهانی نیست. وضعیت تأیید محصول، اثربخشی، ایمنی و مجوز را از مرجع اصلی بررسی کنید.":"This is an exploratory view of indexed records, not a complete global census. Verify regulatory status, efficacy, safety and authorization with the original authority."}</p>
 </main>;
}
