import Link from "next/link";
import {notFound} from "next/navigation";
import {neon} from "@neondatabase/serverless";
import {langs,Lang} from "@/lib/i18n";
export const revalidate=300;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
type BriefItem={id:number;title:string;summary:string;url:string;source:string;category:string;published_at:string|null;phase:string|null;company:string|null;tags:string[];importance:string;score:number};
async function getBriefing():Promise<{generated_at:string;item_count:number;items:BriefItem[]}|null>{
 if(!process.env.DATABASE_URL)return null;
 try{const sql=neon(process.env.DATABASE_URL);const rows=await sql`SELECT generated_at,item_count,items FROM daily_briefings ORDER BY briefing_date DESC LIMIT 1`;return (rows[0] as any)||null}catch{return null}
}
export default async function Briefing({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const data=await getBriefing();
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short"});
 const label=(v:string)=>v==="high"?(fa?"اهمیت بالا":"High importance"):v==="medium"?(fa?"اهمیت متوسط":"Medium importance"):(fa?"استاندارد":"Standard");
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
 <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / DAILY INTELLIGENCE</p><h1>{fa?"گزارش روزانه هوشمندی جهانی":"Daily Global Cell Therapy Briefing"}</h1><p className="intel-sub">{fa?"مهم‌ترین رکوردهای تازه از پژوهش، توسعه بالینی، صنعت و نهادهای نظارتی؛ همراه با لینک منبع اصلی.":"Ranked developments across research, clinical development, industry and regulators, with links to original sources."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/briefing`}>{fa?"English":"فارسی"}</Link></header>
 {!data?<div className="intel-empty">{fa?"هنوز گزارشی تولید نشده است. پس از اجرای جمع‌آوری‌کننده‌ها، گزارش روزانه به‌صورت خودکار ساخته می‌شود.":"No briefing has been generated yet. The daily snapshot is created after the collector workflow runs."}</div>:<>
 <section className="intel-stats"><div><span>{fa?"تعداد موارد منتخب":"Ranked items"}</span><strong>{data.item_count}</strong></div><div><span>{fa?"زمان تولید":"Generated"}</span><strong>{fmt.format(new Date(data.generated_at))}</strong></div><div><span>{fa?"پنجره رصد":"Lookback window"}</span><strong>{fa?"۷۲ ساعت":"72 hours"}</strong></div></section>
 <div className="intel-section-head"><div><p className="eyebrow">EDITORIAL RADAR</p><h2>{fa?"تحولات مهم":"Priority developments"}</h2></div><span>{fa?"رتبه‌بندی الگوریتمی؛ نه توصیه پزشکی":"Algorithmic ranking · not medical advice"}</span></div>
 {(data.items||[]).map((item,i)=><article className="intel-record" key={item.id}><div className="intel-record-meta"><span>#{i+1} · {item.category} · {label(item.importance)}</span>{item.published_at&&<time>{fmt.format(new Date(item.published_at))}</time>}</div><h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3><p>{item.company||item.source} {item.phase?" · "+item.phase:""}</p>{item.summary&&<p>{item.summary.slice(0,500)}{item.summary.length>500?"…":""}</p>}<div className="feed-source">{item.source} · {item.tags?.filter(t=>t.startsWith("tech:")).map(t=>t.slice(5)).join(" · ")}</div></article>)}
 </>}
 <p className="intel-disclaimer">{fa?"اهمیت بر اساس نوع منبع، تازگی و نشانه‌های بالینی/نظارتی محاسبه می‌شود. این رتبه‌بندی جایگزین ارزیابی تخصصی نیست و هر خبر باید در منبع اصلی بررسی شود.":"Importance is estimated from source type, recency and clinical/regulatory signals. This ranking is not expert adjudication; verify every item at its original source."}</p>
 </main>
}
