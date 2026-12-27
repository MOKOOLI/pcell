import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import {notFound} from "next/navigation";
import {neon} from "@neondatabase/serverless";
import {langs,Lang} from "@/lib/i18n";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
export const revalidate=300;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
type BriefItem={id:number;title:string;summary:string;url:string;source:string;category:string;published_at:string|null;phase:string|null;company:string|null;tags:string[];importance:string;score:number};
type Filters={tech?:string;category?:string;importance?:string};
const technologies=["car-t","tcr-t","til","nk","nkt","msc","ipsc","hsc","hspc","treg","gamma-delta-t","cell-manufacturing","gene-therapy","aav-vector","lentiviral-vector","retroviral-vector","adenoviral-vector","non-viral-delivery","genome-editing","crispr","base-editing","prime-editing","gene-replacement","gene-silencing","gene-modified-cell"];
const categories=["clinical_trial","journal","company","news","patent"];
async function getBriefing():Promise<{data:{generated_at:string;item_count:number;items:BriefItem[]}|null;available:boolean}>{
 if(!process.env.DATABASE_URL)return {data:null,available:false};
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT generated_at,item_count,items FROM daily_briefings ORDER BY briefing_date DESC LIMIT 1`;return {data:(rows[0] as any)||null,available:true}}catch{return {data:null,available:false}}
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/briefing", titleFa: "گزارش هوشمندی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Intelligence Briefing | PCELL", descriptionFa: "مرور اولویت‌بندی‌شده تحولات علمی، بالینی، صنعتی و نظارتی در زیست‌بوم جهانی سلول‌درمانی و ژن‌درمانی.", descriptionEn: "A prioritized briefing on scientific, clinical, industry and regulatory developments across the global cell and gene therapy ecosystem." });
}

export default async function Briefing({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Filters>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const briefing=await getBriefing();const data=briefing.data;const query=await searchParams;
 const tech=technologies.includes((query.tech||"").toLowerCase())?(query.tech||"").toLowerCase():"";
 const category=categories.includes(query.category||"")?query.category||"":"";
 const importance=["high","medium","standard"].includes(query.importance||"")?query.importance||"":"";
 const allItems=(data?.items||[]).filter(item=>isCgtRelevantText([item.title,item.summary||"",...(item.tags||[])].join(" ")));
 const items=allItems.filter(item=>(!tech||(item.tags||[]).includes("tech:"+tech))&&(!category||item.category===category)&&(!importance||item.importance===importance));
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short"});
 const label=(v:string)=>v==="high"?(fa?"اهمیت بالا":"High importance"):v==="medium"?(fa?"اهمیت متوسط":"Medium importance"):(fa?"استاندارد":"Standard");
 const categoryLabel=(v:string)=>({clinical_trial:fa?"کارآزمایی بالینی":"Clinical trials",journal:fa?"مقاله علمی":"Research papers",company:fa?"شرکت و محصول":"Companies & products",news:fa?"خبر":"News",patent:fa?"پتنت":"Patents"} as Record<string,string>)[v]||v;
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
 <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / DAILY INTELLIGENCE</p><h1>{fa?"گزارش روزانه هوشمندی جهانی سلول‌درمانی و ژن‌درمانی":"Daily Global Cell & Gene Therapy Briefing"}</h1><p className="intel-sub">{fa?"گزارش را بر اساس فناوری، نوع منبع و سطح اهمیت شخصی‌سازی کن.":"Tailor the briefing by technology, source category and importance."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/briefing`}>{fa?"English":"فارسی"}</Link></header>
 {!briefing.available?<div className="intel-empty" role="status">{fa?"پایگاه داده در دسترس نیست؛ وضعیت تولید گزارش روزانه قابل تأیید نیست.":"The database is unavailable; daily briefing status cannot be verified."}</div>:!data?<div className="intel-empty">{fa?"هنوز گزارشی تولید نشده است. پس از اجرای جمع‌آوری‌کننده‌ها، گزارش روزانه ساخته می‌شود.":"No briefing has been generated yet. The daily snapshot is created after the collector workflow runs."}</div>:<>
 <section className="intel-stats"><div><span>{fa?"موارد منتخب":"Matching items"}</span><strong>{items.length}</strong></div><div><span>{fa?"کل موارد گزارش":"Total briefing items"}</span><strong>{allItems.length}</strong></div><div><span>{fa?"زمان تولید":"Generated"}</span><strong>{fmt.format(new Date(data.generated_at))}</strong></div></section>
 <form method="get" className="briefing-filters">
  <label>{fa?"فناوری":"Technology"}<select name="tech" defaultValue={tech}><option value="">{fa?"همه فناوری‌ها":"All technologies"}</option>{technologies.map(t=><option key={t} value={t}>{t.toUpperCase()}</option>)}</select></label>
  <label>{fa?"نوع منبع":"Source category"}<select name="category" defaultValue={category}><option value="">{fa?"همه منابع":"All categories"}</option>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label>
  <label>{fa?"اهمیت":"Importance"}<select name="importance" defaultValue={importance}><option value="">{fa?"همه سطوح":"All levels"}</option><option value="high">{fa?"بالا":"High"}</option><option value="medium">{fa?"متوسط":"Medium"}</option><option value="standard">{fa?"استاندارد":"Standard"}</option></select></label>
  <button type="submit">{fa?"اعمال فیلتر":"Apply filters"}</button><Link href={`/${lang}/briefing`}>{fa?"پاک‌کردن":"Clear"}</Link>
 </form>
 <div className="intel-section-head"><div><p className="eyebrow">EDITORIAL RADAR</p><h2>{fa?"تحولات مهم":"Priority developments"}</h2></div><span>{fa?"رتبه‌بندی الگوریتمی؛ نه توصیه پزشکی":"Algorithmic ranking · not medical advice"}</span></div>
 {items.length===0?<div className="intel-empty">{fa?"با این فیلترها موردی پیدا نشد. فیلترها را تغییر بده.":"No records match these filters. Try changing your selections."}</div>:items.map((item,i)=><article className="intel-record" key={item.id}><div className="intel-record-meta"><span>#{i+1} · {categoryLabel(item.category)} · {label(item.importance)}</span>{item.published_at&&<time>{fmt.format(new Date(item.published_at))}</time>}</div><h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3><p>{item.company||item.source} {item.phase?" · "+item.phase:""}</p>{item.summary&&<p>{item.summary.slice(0,500)}{item.summary.length>500?"…":""}</p>}<div className="feed-source">{item.source} · {item.tags?.filter(t=>t.startsWith("tech:")).map(t=>t.slice(5)).join(" · ")}</div></article>)}
 </>}
 <p className="intel-disclaimer">{fa?"فیلترهای این نسخه از طریق نشانی صفحه اعمال می‌شوند و هنوز به حساب کاربری متصل یا بین دستگاه‌ها ذخیره نمی‌شوند. اهمیت بر اساس نوع منبع، تازگی و نشانه‌های بالینی/نظارتی محاسبه می‌شود؛ هر خبر باید در منبع اصلی بررسی شود.":"Filters in this release are URL-based and are not yet saved to a user account or synchronized across devices. Importance is algorithmic, not expert adjudication; verify each item at its original source."}</p>
 </main>
}
