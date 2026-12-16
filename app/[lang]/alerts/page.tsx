import Link from "next/link";
import {notFound} from "next/navigation";
import {neon} from "@neondatabase/serverless";
import {langs,Lang} from "@/lib/i18n";
export const revalidate=300;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
type Event={id:number;nct_id:string;title:string;source_url:string;change_type:string;previous_data:Record<string,unknown>;current_data:Record<string,unknown>;detected_at:string};
function displayValue(value:unknown):string{
 if(value===null||value===undefined||value==="")return "—";
 if(typeof value==="string"||typeof value==="number"||typeof value==="boolean")return String(value);
 try{return JSON.stringify(value)}catch{return String(value)}
}
async function getEvents():Promise<Event[]>{
 if(!process.env.DATABASE_URL)return [];
 try{const sql=neon(process.env.DATABASE_URL);return await sql`SELECT id,nct_id,title,source_url,change_type,previous_data,current_data,detected_at FROM trial_change_events ORDER BY detected_at DESC LIMIT 100` as Event[]}
 catch{return []}
}
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const fa=lang==="fa";
 const title=fa?"پایش تغییرات کارآزمایی‌های بالینی | PCELL":"Clinical Trial Change Monitor | PCELL";
 const description=fa?"تغییرات مشاهده‌شده در کارآزمایی‌های ثبت‌شده، از جمله وضعیت و فیلدهای کلیدی مطالعه را پایش کنید.":"Monitor observed changes in registered clinical trials, including status and key study fields.";
 const canonical=`/${lang}/alerts`;
 return {
  title,description,
  alternates:{canonical,languages:{fa:"/fa/alerts",en:"/en/alerts"}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir${canonical}`,locale:fa?"fa_IR":"en_US"},
 };
}

export default async function Alerts({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";const events=await getEvents();
 const names:Record<string,string>=fa?{title:"عنوان مطالعه",summary:"خلاصه/اطلاعات",phase:"فاز",sponsor:"حامی مالی"}:{title:"Study title",summary:"Summary / record details",phase:"Phase",sponsor:"Sponsor"};
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short"});
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / CHANGE MONITOR</p><h1>{fa?"پایش تغییرات کارآزمایی‌ها":"Clinical Trial Change Monitor"}</h1><p className="intel-sub">{fa?"تاریخچه تغییرات ثبت‌شده از زمان فعال‌سازی پایش؛ هر رویداد به رکورد اصلی ClinicalTrials.gov پیوند دارد.":"Observed record changes since monitoring was enabled. Every event links back to the original ClinicalTrials.gov record."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/alerts`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"تغییرات ثبت‌شده":"Recorded changes"}</span><strong>{events.length}</strong></div><div><span>{fa?"بازه نمایش":"Display window"}</span><strong>{fa?"۱۰۰ رویداد اخیر":"Latest 100"}</strong></div><div><span>{fa?"منبع":"Source"}</span><strong>ClinicalTrials.gov</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">CHANGE HISTORY</p><h2>{fa?"رویدادهای پایش":"Observed changes"}</h2></div></div>
  {events.length===0?<div className="intel-empty">{fa?"هنوز تغییری پس از شروع پایش ثبت نشده است. اولین اجرای پایش فقط وضعیت پایه را ثبت می‌کند؛ تغییرات در اجراهای بعدی ظاهر می‌شوند.":"No changes have been observed since monitoring started. The first run creates baseline snapshots; changes appear after subsequent collection runs."}</div>:events.map(e=><article className="intel-record" key={e.id}><div className="intel-record-meta"><span>{e.nct_id} · {e.change_type}</span><time>{fmt.format(new Date(e.detected_at))}</time></div><h3><a href={e.source_url} target="_blank" rel="noopener noreferrer">{e.title}</a></h3><div className="phase-strip">{Object.keys(e.current_data||{}).filter(k=>(e.previous_data||{})[k] !== (e.current_data||{})[k]).map(k=><div key={k}><b>↻</b><span>{names[k]||k}: {displayValue((e.previous_data||{})[k])} → {displayValue((e.current_data||{})[k])}</span></div>)}</div></article>)}
  <p className="intel-disclaimer">{fa?"این سامانه تغییرات قابل مشاهده در رکوردهای ذخیره‌شده را از زمان شروع Snapshot ثبت می‌کند؛ تاریخچه پیش از فعال‌سازی قابل بازیابی نیست و خلاصه رکورد لزوماً تغییر یک فیلد منفرد را اثبات نمی‌کند.":"This monitor records changes in stored study records from the first snapshot onward. Earlier history cannot be reconstructed, and a changed summary is not proof of a single-field change in the upstream registry."}</p>
 </main>
}
