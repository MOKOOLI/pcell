import { notFound } from "next/navigation";
import Link from "next/link";
import { getItemsWithStatus, getIndexMetrics } from "@/lib/db";
import { searchLiterature } from "@/lib/literature-intelligence";
import { searchTrialIntelligence } from "@/lib/trial-intelligence";
import { langs, t, Lang } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import IntelligencePulse from "@/components/IntelligencePulse";
import CellTherapyHero from "@/components/CellTherapyHero";
import ScienceVisualShowcase from "@/components/ScienceVisualShowcase";
import EvidenceProvenance from "@/components/EvidenceProvenance";

export const revalidate = 300;
const types = ["clinical_trial", "patent", "journal", "company", "news"] as const;
const modules = [
 {href:"insights",en:"Latest findings & collaboration",fa:"نبض تازه‌های علمی و همکاری‌ها",descEn:"A curated, source-linked stream for centres, researchers and industry partners",descFa:"گزیده‌ای منبع‌محور از تازه‌های علمی و بالینی، همراه با مسیر مشارکت مراکز تخصصی",icon:"✦"},
 {href:"partners",en:"Institutional collaboration",fa:"شبکه همکاری مراکز تخصصی",descEn:"Introduce your centre, capabilities and scientific or industry partnership interests",descFa:"معرفی مرکز، توانمندی‌ها و زمینه‌های همکاری علمی و صنعتی",icon:"◎"},
 {href:"regulatory",en:"GMP, regulatory & licensing guide",fa:"دانشنامه GMP، مقررات و مجوزها",descEn:"Navigate official CGT quality requirements, regulatory pathways and source-linked guidance",descFa:"مرور الزامات کیفیت، مسیرهای نظارتی و راهنماهای رسمی CGT با ارجاع مستقیم به منابع",icon:"⚖"},
 {href:"breakthroughs",en:"Latest CGT breakthroughs",fa:"آخرین دستاوردها و تحولات سلول‌درمانی و ژن‌درمانی",descEn:"Recent research, clinical progress, regulatory products and patents",descFa:"تازه‌ترین پژوهش‌ها، پیشرفت‌های بالینی، محصولات نظارتی و پتنت‌ها",icon:"✦"},
 {href:"opportunities",en:"Careers, academic & investment opportunities",fa:"فرصت‌های شغلی، تحصیلی و سرمایه‌گذاری",descEn:"CGT jobs, PhD and postdoc roles, grants, partnerships and investable projects",descFa:"فرصت‌های شغلی، دکتری و پسادکتری، گرنت، همکاری و طرح‌های جذب سرمایه CGT",icon:"↗"},
 {href:"academy",en:"PCELL Academy",fa:"آکادمی سل‌تراپی و ژن‌تراپی",descEn:"Evidence-led learning pathways based on peer-reviewed cell and gene therapy research",descFa:"مسیرهای آموزشی مبتنی بر مقالات داوری‌شده و شواهد معتبر سلول‌درمانی و ژن‌درمانی",icon:"✧"},
 {href:"research-development",en:"Research development & validation",fa:"هاب توسعه و اعتبارسنجی پژوهش",descEn:"Turn a research idea into a reproducible, ethically sound and translationally relevant study plan",descFa:"تبدیل ایده پژوهشی به طرحی تکرارپذیر، اخلاق‌مدار و دارای مسیر ترجمانی روشن",icon:"⌘"},
 {href:"api",en:"Developer hub & public API",fa:"مرکز توسعه‌دهندگان و API عمومی",descEn:"Explore documented read-only endpoints for PCELL intelligence",descFa:"استفاده از مسیرهای مستندشده و فقط‌خواندنی API هوشمندی PCELL",icon:"⌘"},
 {href:"diseases",en:"Disease intelligence",fa:"هوشمندی بیماری‌ها",descEn:"Explore disease-led links between molecular targets, evidence and clinical development",descFa:"کاوش ارتباط بیماری‌ها با اهداف مولکولی، شواهد و توسعه بالینی",icon:"✚"},
 {href:"atlas",en:"Global cell and gene therapy atlas",fa:"اطلس جهانی سلول‌درمانی و ژن‌درمانی",descEn:"Explore cell and gene therapy trial sites across countries and phases",descFa:"کاوش مراکز مطالعات در کشورها و فازهای مختلف",icon:"◎"},
 {href:"intelligence",en:"Global intelligence",fa:"هوش جهانی",descEn:"Search the indexed cell and gene therapy landscape",descFa:"جست‌وجوی یکپارچه اخبار، مقالات و مطالعات",icon:"⌕"},
 {href:"pipeline",en:"Clinical pipeline",fa:"خط توسعه بالینی",descEn:"Track trials, phases and sponsors",descFa:"رصد کارآزمایی‌ها، فازها و حامیان",icon:"◫"},
 {href:"trial-intelligence",en:"Trial outcome intelligence",fa:"هوش پیامدهای کارآزمایی",descEn:"Explore primary and secondary outcomes, collaborators and registry changes",descFa:"بررسی پیامدهای اولیه و ثانویه، همکاران و تغییرات رجیستری",icon:"⌁"},
 {href:"companies",en:"Company intelligence",fa:"هوش شرکت‌ها",descEn:"Explore organizations and activity",descFa:"بررسی شرکت‌ها و فعالیت‌های آن‌ها",icon:"⌂"},
 {href:"grants",en:"Grant opportunities",fa:"فرصت‌های گرنت",descEn:"Discover official funding calls for cell and gene therapy",descFa:"کشف فراخوان‌های رسمی تأمین مالی سلول‌درمانی و ژن‌درمانی",icon:"✧"},
 {href:"products",en:"Product registry",fa:"ثبت محصولات",descEn:"Review cell and gene therapy products",descFa:"مرور محصولات سلولی و ژنی",icon:"◇"},
 {href:"evidence",en:"Evidence map",fa:"نقشه شواهد",descEn:"Navigate the indexed evidence base",descFa:"کاوش در مجموعه شواهد گردآوری‌شده",icon:"⌘"},
 {href:"patents",en:"Patent & technology intelligence",fa:"هوشمندی پتنت و فناوری",descEn:"Explore indexed patent records and explicit trial references",descFa:"کاوش رکوردهای پتنت و ارجاع‌های صریح به کارآزمایی‌ها",icon:"⌑"},
 {href:"molecular",en:"Molecular & target intelligence",fa:"هوشمندی مولکولی و اهداف درمانی",descEn:"Explore genes, proteins, pathways and molecular structures",descFa:"کاوش ژن‌ها، پروتئین‌ها، مسیرهای زیستی و ساختارهای مولکولی",icon:"⌬"},
 {href:"industry",en:"Industry & business ecosystem",fa:"اکوسیستم صنعت و کسب‌وکار",descEn:"Connect GMP/CDMO facilities, suppliers, industrial readiness, investment, cold chain and training",descFa:"اتصال مراکز GMP و CDMO، تأمین‌کنندگان، آمادگی صنعتی، سرمایه‌گذاری، زنجیره سرد و آموزش",icon:"◈"},
 {href:"manufacturing",en:"Manufacturing, GMP & CMC",fa:"هوشمندی تولید، GMP و CMC",descEn:"Monitor explicitly tagged manufacturing and process-development signals",descFa:"پایش سیگنال‌های صریح تولید و توسعه فرایند",icon:"⚙"},
 {href:"safety",en:"Regulatory & safety intelligence",fa:"هوشمندی رگولاتوری و ایمنی",descEn:"Review indexed regulatory-decision signals with source provenance",descFa:"مرور سیگنال‌های رگولاتوری ایندکس‌شده با منشأ داده",icon:"⛨"},
 {href:"alerts",en:"Trial change monitor",fa:"پایش تغییرات",descEn:"Follow changes in registered studies",descFa:"پیگیری تغییرات مطالعات ثبت‌شده",icon:"◉"},
 {href:"radar",en:"Global live radar",fa:"رادار زنده جهانی",descEn:"Monitor fresh clinical, regulatory and industry signals",descFa:"پایش سیگنال‌های تازه بالینی، رگولاتوری و صنعتی",icon:"◌"},
 {href:"funding",en:"Global funding intelligence",fa:"هوشمندی جهانی تأمین مالی",descEn:"Separate open funding calls from awarded-grant history",descFa:"تفکیک فراخوان‌های باز از سوابق گرنت‌های اعطاشده",icon:"＄"},
 {href:"investments",en:"Investment & deal radar",fa:"رادار سرمایه‌گذاری و معاملات",descEn:"Track financing, investors, M&A and partnerships",descFa:"رصد تأمین مالی، سرمایه‌گذاران، ادغام و مشارکت‌ها",icon:"↗"},
 {href:"events",en:"Events & live sessions",fa:"رویدادها و نشست‌های زنده",descEn:"Discover congresses, webinars and expert video sessions",descFa:"کشف کنگره‌ها، وبینارها و نشست‌های تصویری تخصصی",icon:"◉"},
 {href:"live",en:"Video conference center",fa:"مرکز کنفرانس ویدئویی",descEn:"Join approved live webinars, scientific sessions and conference replays",descFa:"ورود به وبینارها، نشست‌های علمی و آرشیو کنفرانس‌های تأییدشده",icon:"▣"},
 {href:"scientists",en:"Scientist network",fa:"شبکه پژوهشگران",descEn:"Discover verified experts and build scientific connections",descFa:"یافتن متخصصان تأییدشده و توسعه ارتباطات علمی",icon:"♙"},
 {href:"sources",en:"Source health monitor",fa:"پایش سلامت منابع",descEn:"Inspect provider availability, collector runs and freshness",descFa:"بررسی اتصال منابع، اجرای گردآورها و تازگی داده‌ها",icon:"⌘"},
 {href:"briefing",en:"Daily intelligence briefing",fa:"گزارش روزانه هوشمندی",descEn:"Review prioritized developments across the ecosystem",descFa:"مرور تحولات اولویت‌بندی‌شده اکوسیستم",icon:"▤"},
 {href:"iran",en:"Iran industry intelligence",fa:"هوشمندی صنعت ایران",descEn:"Explore local organizations and Iran-linked trial signals",descFa:"بررسی سازمان‌های داخلی و سیگنال‌های مطالعات مرتبط با ایران",icon:"◎"},
 {href:"competitive-intelligence",en:"Competitive pipeline intelligence",fa:"هوشمندی رقابتی خط توسعه",descEn:"Compare modalities, companies and clinical milestones",descFa:"مقایسه فناوری‌ها، شرکت‌ها و نقاط عطف بالینی",icon:"◇"},
];
const featured=["industry","insights","partners","regulatory","intelligence","pipeline","breakthroughs","opportunities","research-development","investments","companies","grants","funding","scientists","events","safety","briefing"];
const cleanSummary=(x:string)=>x.replace(/\s*·?\s*Total project cost:\s*0\b/gi,"").replace(/CORDIS project ID:\s*\d+\s*·?\s*/i,"").trim();
const sourceTypeLabel=(value:string,fa:boolean,labels:Record<string,string>)=>{
 const normalized=value.replace(/\\_/g,"_");
 if(labels[normalized]) return labels[normalized];
 if(normalized==="industry_news") return fa?"خبر صنعتی":"Industry news";
 return normalized.replace(/[_-]+/g," ");
};
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;if (!langs.includes(lang as Lang)) return {};
 const L = t[lang as Lang];return { title: L.site, description: L.tagline, alternates: { canonical: `/${lang}`, languages: { fa: "/fa", en: "/en" } }, openGraph: { type: "website", siteName: "PCELL", title: L.site, description: L.tagline, url: `https://gcelltherapy.ir/${lang}`, locale: lang === "fa" ? "fa_IR" : "en_US", alternateLocale: lang === "fa" ? ["en_US"] : ["fa_IR"] }, twitter: { card: "summary_large_image", title: L.site, description: L.tagline } };
}
export default async function Home({ params, searchParams }: {params: Promise<{ lang: string }>; searchParams: Promise<{ type?: string }>}) {
 const { lang } = await params;const { type } = await searchParams;
 if (!langs.includes(lang as Lang)) notFound();
 const l=lang as Lang,L=t[l],fa=l==="fa";const active=types.includes(type as any)?type:undefined;
 const [feedResult,indexMetrics]=await Promise.all([getItemsWithStatus(active),getIndexMetrics()]);const allItems=feedResult.items;const items=allItems;
 const liveFallback = !feedResult.available ? await Promise.allSettled([
  searchTrialIntelligence("CAR-T", "", 8),
  searchLiterature("CAR-T", 8),
 ]) : null;
 const liveTrialResult = liveFallback?.[0];
 const liveLiteratureResult = liveFallback?.[1];
 const liveTrials = liveTrialResult?.status === "fulfilled" && liveTrialResult.value.available ? liveTrialResult.value.trials : [];
 const liveWorks = liveLiteratureResult?.status === "fulfilled" && liveLiteratureResult.value.available ? liveLiteratureResult.value.works : [];
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const snapshotAt=allItems.map((item:any)=>item.fetched_at).filter((value:any)=>value&&Number.isFinite(new Date(value).getTime())).sort((a:any,b:any)=>new Date(b).getTime()-new Date(a).getTime())[0]||null;
 const count=(k:string)=>indexMetrics ? (indexMetrics.byType[k]??0) : null;
 const labels:Record<string,string>=fa?{clinical_trial:"کارآزمایی بالینی",patent:"پتنت",journal:"مقاله علمی",company:"شرکت / محصول",news:"خبر"}:{clinical_trial:"Clinical trials",patent:"Patents",journal:"Research papers",company:"Companies & products",news:"News"};
 return <main className="home-shell home-inst" dir={fa?"rtl":"ltr"} lang={l}>
  <header className="home-topbar">
   <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark cell-brand-mark" aria-hidden="true"><img src="/pcell-mark.svg" alt="" width="30" height="30" /></span><span><b>PCELL</b><small>GLOBAL CELL & GENE THERAPY INTELLIGENCE</small></span></Link>
   <SiteNav lang={l} />
   <Link className="language-pill" href={`/${fa?"en":"fa"}`}>{fa?"EN":"فارسی"}</Link>
  </header>
  <section className="home-hero">
   <div className="hero-copy"><span className="hero-kicker"><i/> {fa?"هوشمندی جهانی برای تصمیم‌های دقیق‌تر در سلول‌درمانی و ژن‌درمانی":"GLOBAL CELL & GENE THERAPY INTELLIGENCE"}</span>
    <h1>{fa?<>آینده <em>سلول‌درمانی و ژن‌درمانی</em><br/>را هوشمندانه رصد کنید</>:<>See the future of<br/><em>cell &amp; gene therapy</em>, clearly.</>}</h1>
    <p>{fa?"از شواهد علمی و کارآزمایی‌های بالینی تا خط توسعه شرکت‌ها و محصولات؛ تصویری یکپارچه از اکوسیستم جهانی سلول‌درمانی و ژن‌درمانی برای پژوهشگران، مدیران و تصمیم‌گیران.":"Connect scientific evidence, clinical trials, company pipelines and emerging products across cell and gene therapy in one intelligence workspace built for researchers, executives and strategic decision-makers."}</p>
    <form className="hero-search" action={`/${l}/intelligence`} role="search"><select name="type" aria-label={fa?"نوع رکورد":"Record type"}><option value="">{fa?"همه":"All"}</option>{types.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select><input name="q" type="search" aria-label={fa?"عبارت جست‌وجو":"Search"} placeholder={fa?"مثلاً CAR-T، ژن‌درمانی، سلول بنیادی مزانشیمی":"e.g. CAR-T, gene therapy, mesenchymal stem cells"} /><button type="submit">{fa?"جست‌وجو":"Search"}</button></form>
    <p className="hero-eg">{fa?"نمونه جست‌وجو:":"Try:"}{["CAR-T","AAV","iPSC","GMP"].map(q=><Link key={q} href={`/${l}/intelligence?q=${q}`}>{q}</Link>)}</p>
    <div className="hero-actions"><Link className="primary-cta" href={`/${l}/intelligence`}>{fa?"کاوش در داده‌ها":"Explore intelligence"} <span>↗</span></Link><Link className="secondary-cta" href={`/${l}/pipeline`}>{fa?"مشاهده خط توسعه":"View clinical pipeline"}</Link><Link className="secondary-cta" href={`/${l}/industry`}>{fa?"صنعت و کسب‌وکار":"Industry & business"}</Link></div>
   </div>
   <CellTherapyHero fa={fa} />
  </section>
  <ScienceVisualShowcase lang={l} />
  <EvidenceProvenance lang={l} />
  <section className="metrics-row" aria-label="Database overview">
   <div className="metric-lead"><span>{fa?"پایگاه داده PCELL":"PCELL INDEX"}</span><b>{indexMetrics ? `${indexMetrics.sampled?"≥":""}${indexMetrics.total.toLocaleString(fa?"fa-IR":"en-US")}` : "—"}</b><small>{indexMetrics ? (indexMetrics.sampled ? (fa?"حداقل رکورد مرتبط؛ شمارش از نمونه ۱۰هزار رکورد":"at least · 10,000-record scan cap reached") : (fa?"رکورد مرتبط در پایگاه":"CGT-relevant indexed records")) : (fa?"آمار فعلاً در دسترس نیست":"metrics temporarily unavailable")}</small></div>
   {types.map(k=><Link className={`metric-tile${count(k)===0?" is-soon":""}`} key={k} href={`/${l}?type=${k}`}><span>{labels[k]}</span><b>{count(k)===null ? "—" : indexMetrics?.sampled ? (count(k)===0 ? (fa?"در نمونه دیده نشد":"Not observed in sample") : `≥${count(k)!.toLocaleString(fa?"fa-IR":"en-US")}`) : count(k)===0 ? (fa?"به‌زودی":"Coming soon") : count(k)!.toLocaleString(fa?"fa-IR":"en-US")}</b><small>{indexMetrics ? (indexMetrics.sampled ? (fa?"حداقل در نمونه":"sample lower bound") : (count(k)===0 ? "" : (fa?"رکورد":"records"))) : (fa?"آمار در دسترس نیست":"metrics unavailable")}</small></Link>)}
  </section>
  <p className="metrics-definition-note">{fa
    ? "تعریف آمار: عدد کارآزمایی در صفحه اصلی از رکوردهای منتشرشده با نوع منبع «کارآزمایی بالینی» در نمایه عمومی محاسبه می‌شود؛ صفحه خط توسعه فقط رکوردهایی را نمایش می‌دهد که از فیلترهای اختصاصی مطالعه و ارتباط CGT عبور کرده‌اند و سپس بین درمان مستقیم و مطالعات مرتبط با پیوند تفکیک می‌شوند. بنابراین اعداد این دو نما الزاماً برابر نیستند و هیچ‌کدام سرشماری کامل همه مطالعات جهان محسوب نمی‌شوند."
    : "Metric definition: the homepage trial count reflects published records classified under the clinical-trial source type in the public index. The pipeline view applies its own study and CGT-relevance filters, then separates direct therapy from transplant-associated studies. These views therefore need not match, and neither is a census of all global studies."}</p>
  {feedResult.available?<IntelligencePulse items={allItems} lang={l} asOf={snapshotAt} />:<section className="database-status" role="status"><b>{fa?"فید زنده PCELL از منابع علمی و رجیستری":"PCELL live feeds from scientific and registry sources"}</b><p>{fa?"این وضعیت به معنی حذف داده‌ها نیست؛ داده‌ها حذف نشده‌اند و پایگاه داده آرشیوی موقتاً پاسخ نمی‌دهد. اطلاعات زیر مستقیماً از منابع عمومی علمی و رجیستری دریافت شده‌اند و هر رکورد به منبع اصلی متصل است.":"This does not mean records were deleted or the index is empty; the archived database is temporarily unavailable, while the records below are retrieved directly from public scientific and registry sources. Each record links to its original source."}</p><p>{fa?"تعداد کارآزمایی‌های زنده: ":"Live trials: "}{liveTrials.length} · {fa?"مقالات علمی: ":"Research records: "}{liveWorks.length}</p></section>}
  <section className="module-section"><div className="section-heading"><div><span className="section-overline">INTELLIGENCE WORKSPACE</span><h2>{fa?"از داده تا بینش":"Explore the intelligence workspace"}</h2><p>{fa?"ابزارهای اصلی برای رصد اکوسیستم سلول‌درمانی و ژن‌درمانی":"Purpose-built views to navigate the cell and gene therapy ecosystem."}</p></div><Link className="view-all" href={`/${l}/intelligence`}>{fa?"همه ابزارها":"All tools"}</Link></div>
   <div className="module-grid">{modules.filter(m=>featured.includes(m.href)).map((m)=><Link className="module-card" href={`/${l}/${m.href}`} key={m.href}><div className="module-card-top"><span className="module-icon">{m.icon}</span></div><h3>{fa?m.fa:m.en}</h3><p>{fa?m.descFa:m.descEn}</p><span className="module-arrow">↗</span></Link>)}</div>
  </section>
  <section className="feed-section"><div className="section-heading"><div><span className="section-overline">{fa?"تازه‌های پایگاه":"LATEST FROM THE INDEX"}</span><h2>{fa?"تازه‌ترین یافته‌ها":"Latest intelligence"}</h2><p>{fa?"تازه‌ترین رکوردهای نمایه‌شده از منابع متصل":"Recently indexed records from connected sources."}</p></div><Link className="view-all" href={`/${l}/insights`}>{fa?"نبض تازه‌ها و همکاری":"Latest findings & collaboration"} ↗</Link></div>
   <div className="feed-filters"><Link className={!active?"filter-active":""} href={`/${l}`}>{fa?"همه":"All"}</Link>{types.map(k=><Link className={active===k?"filter-active":""} key={k} href={`/${l}?type=${k}`}>{labels[k]}</Link>)}</div>
   {!feedResult.available?(liveTrials.length+liveWorks.length===0?<div className="empty-feed">{fa?"فیدهای زنده در این لحظه پاسخ ندادند؛ کمی بعد دوباره تلاش کنید.":"Live feeds did not return records at this moment. Please retry shortly."}</div>:<div className="feed-grid">
    {liveTrials.slice(0,8).map(i=><article className="feed-card" key={"live-trial-"+i.external_id}><div className="feed-meta"><span>{fa?"کارآزمایی · رجیستری زنده":"Clinical trial · live registry"}</span><time>{i.published_at?fmt.format(new Date(i.published_at)):(fa?"تاریخ نامشخص":"Date unavailable")}</time></div><h3><a href={i.original_url} target="_blank" rel="noopener noreferrer">{i.title_en}</a></h3>{i.summary_en&&<p>{i.summary_en.length>220?i.summary_en.slice(0,220)+"…":i.summary_en}</p>}<div className="feed-source">{i.company||"ClinicalTrials.gov"}{i.trial_phase&&<span>{i.trial_phase}</span>}{i.trial_status&&<span>{i.trial_status.replace(/_/g," ")}</span>}</div></article>)}
    {liveWorks.slice(0,8).map(i=><article className="feed-card" key={"live-work-"+i.id}><div className="feed-meta"><span>{fa?"مقاله علمی · فهرست زنده":"Research · live index"}</span><time>{i.publicationDate?fmt.format(new Date(i.publicationDate)):(fa?"تاریخ نامشخص":"Date unavailable")}</time></div><h3><a href={i.url} target="_blank" rel="noopener noreferrer">{i.title}</a></h3>{i.abstract&&<p>{i.abstract.length>220?i.abstract.slice(0,220)+"…":i.abstract}</p>}<div className="feed-source">{i.source}{i.journal&&<span>{i.journal}</span>}{i.openAccess===true&&<span>{fa?"دسترسی آزاد":"Open access"}</span>}</div></article>)}
   </div>):items.length===0?<div className="empty-feed">{L.empty}</div>:<div className="feed-grid">{items.slice(0,12).map(i=>{const title=fa&&i.title_fa?i.title_fa:i.title_en;const sum0=fa&&i.summary_fa?i.summary_fa:i.summary_en;const sum=sum0?cleanSummary(sum0):sum0;return <article className="feed-card" key={i.id}><div className="feed-meta"><span>{sourceTypeLabel(i.source_type,fa,labels)}</span><time>{fa?"ثبت در پایگاه: ":"Indexed: "}{i.fetched_at?fmt.format(new Date(i.fetched_at)):(fa?"نامشخص":"unknown")}{i.published_at?(fa?" · انتشار: ":" · Published: ")+fmt.format(new Date(i.published_at)):""}</time></div><h3><a href={i.original_url} target="_blank" rel="noopener noreferrer">{title}</a></h3>{sum&&<p>{sum.length>220?sum.slice(0,220)+"…":sum}</p>}<div className="feed-source">{i.source_name||"PCELL INDEX"}{i.trial_phase&&<span>{i.trial_phase}</span>}</div></article>})}</div>}
  </section>
  <section className="partner-strip"><div><span className="section-overline">{fa?"همکاری با PCELL":"PARTNER WITH PCELL"}</span><h2>{fa?"به توسعه آینده سلول‌درمانی و ژن‌درمانی کمک کنید":"Support the future of cell and gene therapy intelligence"}</h2><p>{fa?"برای اسپانسری، حمایت علمی یا تبلیغات هدفمند در پلتفرم با ما همکاری کنید.":"Reach a focused global audience across cell and gene therapy research, clinical development and industry."}</p></div><div className="hero-actions"><Link href={`/${l}/newsletter`} className="primary-cta">{fa?"عضویت در خبرنامه":"Join the newsletter"} ↗</Link><Link href={`/${l}/partners`} className="secondary-cta">{fa?"همکاری مراکز تخصصی":"Institutional partnerships"}</Link></div></section>
  <section className="partner-strip">
   <div><span className="section-overline">{fa?"ارتباط مستقیم با مدیریت":"CONTACT THE ADMINISTRATOR"}</span><h2>{fa?"پیشنهاد، پرسش یا همکاری دارید؟":"Questions, suggestions or collaboration?"}</h2><p>{fa?"از راه‌های رسمی ارتباطی PCELL با مدیریت در تماس باشید.":"Reach the PCELL administrator through the official contact channels."}</p></div>
   <div className="hero-actions"><a className="primary-cta" href="mailto:Gcelltherapy@gmail.com">Gcelltherapy@gmail.com ↗</a><a className="secondary-cta" href="https://t.me/moh3nko" target="_blank" rel="noopener noreferrer">Telegram: @moh3nko ↗</a></div>
  </section>
  <footer className="home-footer"><span>PCELL — GLOBAL CELL & GENE THERAPY INTELLIGENCE</span><span>{fa?"داده‌ها از منابع عمومی گردآوری می‌شوند؛ پوشش پایگاه جامع و کامل نیست.":"Public-source intelligence. Coverage is evolving and is not exhaustive."}</span><span><Link href={`/${l}/contact`}>{fa?"ارتباط با مدیریت":"Contact administration"}</Link></span></footer>
 </main>;
}
