import { notFound } from "next/navigation";
import Link from "next/link";
import { getItems } from "@/lib/db";
import { langs, t, Lang } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import IntelligencePulse from "@/components/IntelligencePulse";

export const revalidate = 300;
const types = ["clinical_trial", "patent", "journal", "company", "news"] as const;
const modules = [
 {href:"atlas",en:"Global cell therapy atlas",fa:"اطلس جهانی سلول‌درمانی",descEn:"Explore trial sites across countries and phases",descFa:"کاوش مراکز مطالعات در کشورها و فازهای مختلف",icon:"◎"},
 {href:"intelligence",en:"Global intelligence",fa:"هوش جهانی",descEn:"Search the indexed cell-therapy landscape",descFa:"جست‌وجوی یکپارچه اخبار، مقالات و مطالعات",icon:"⌕"},
 {href:"pipeline",en:"Clinical pipeline",fa:"خط توسعه بالینی",descEn:"Track trials, phases and sponsors",descFa:"رصد کارآزمایی‌ها، فازها و حامیان",icon:"◫"},
 {href:"trial-intelligence",en:"Trial outcome intelligence",fa:"هوش پیامدهای کارآزمایی",descEn:"Explore primary and secondary outcomes, collaborators and registry changes",descFa:"بررسی پیامدهای اولیه و ثانویه، همکاران و تغییرات رجیستری",icon:"⌁"},
 {href:"companies",en:"Company intelligence",fa:"هوش شرکت‌ها",descEn:"Explore organizations and activity",descFa:"بررسی شرکت‌ها و فعالیت‌های آن‌ها",icon:"⌂"},
 {href:"grants",en:"Grant opportunities",fa:"فرصت‌های گرنت",descEn:"Discover official funding calls for cell and gene therapy",descFa:"کشف فراخوان‌های رسمی تأمین مالی سلول‌درمانی و ژن‌درمانی",icon:"✧"},
 {href:"products",en:"Product registry",fa:"ثبت محصولات",descEn:"Review cell and gene therapy products",descFa:"مرور محصولات سلولی و ژنی",icon:"◇"},
 {href:"evidence",en:"Evidence map",fa:"نقشه شواهد",descEn:"Navigate the indexed evidence base",descFa:"کاوش در مجموعه شواهد گردآوری‌شده",icon:"⌘"},
 {href:"alerts",en:"Trial change monitor",fa:"پایش تغییرات",descEn:"Follow changes in registered studies",descFa:"پیگیری تغییرات مطالعات ثبت‌شده",icon:"◉"},
];
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;if (!langs.includes(lang as Lang)) return {};
 const L = t[lang as Lang];return { title: L.site, description: L.tagline, alternates: { languages: { fa: "/fa", en: "/en" } } };
}
export default async function Home({ params, searchParams }: {params: Promise<{ lang: string }>; searchParams: Promise<{ type?: string }>}) {
 const { lang } = await params;const { type } = await searchParams;
 if (!langs.includes(lang as Lang)) notFound();
 const l=lang as Lang,L=t[l],fa=l==="fa";const active=types.includes(type as any)?type:undefined;
 const allItems=await getItems();const items=active?allItems.filter(i=>i.source_type===active):allItems;
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const count=(k:string)=>allItems.filter(i=>i.source_type===k).length;
 const labels:Record<string,string>=fa?{clinical_trial:"کارآزمایی بالینی",patent:"پتنت",journal:"مقاله علمی",company:"شرکت / محصول",news:"خبر"}:{clinical_trial:"Clinical trials",patent:"Patents",journal:"Research papers",company:"Companies & products",news:"News"};
 return <main className="home-shell" dir={fa?"rtl":"ltr"} lang={l}>
  <header className="home-topbar">
   <Link className="brand-lockup" href={`/${l}`}><span className="brand-mark cell-brand-mark" aria-hidden="true"><i/><b/><em/></span><span><b>PCELL</b><small>GLOBAL CELL THERAPY INTELLIGENCE</small></span></Link>
   <SiteNav lang={l} />
   <Link className="language-pill" href={`/${fa?"en":"fa"}`}>{fa?"EN":"فارسی"}</Link>
  </header>
  <section className="home-hero">
   <div className="hero-copy"><span className="hero-kicker"><i/> {fa?"هوشمندی جهانی برای تصمیم‌های دقیق‌تر در سلول‌درمانی":"GLOBAL CELL & GENE THERAPY INTELLIGENCE"}</span>
    <h1>{fa?<>آینده <em>سلول‌درمانی</em><br/>را هوشمندانه رصد کنید</>:<>See the future of<br/><em>cell therapy</em>, clearly.</>}</h1>
    <p>{fa?"از شواهد علمی و کارآزمایی‌های بالینی تا خط توسعه شرکت‌ها و محصولات؛ تصویری یکپارچه از اکوسیستم جهانی سلول‌درمانی برای پژوهشگران، مدیران و تصمیم‌گیران.":"Connect scientific evidence, clinical trials, company pipelines and emerging products in one intelligence workspace built for researchers, executives and strategic decision-makers."}</p>
    <div className="hero-actions"><Link className="primary-cta" href={`/${l}/intelligence`}>{fa?"کاوش در داده‌ها":"Explore intelligence"} <span>↗</span></Link><Link className="secondary-cta" href={`/${l}/pipeline`}>{fa?"مشاهده خط توسعه":"View clinical pipeline"}</Link></div>
   </div>
   <div className="hero-visual cell-visual" role="img" aria-label={fa?"نمای سه‌بعدی پویای یک سلول T مهندسی‌شده با گیرنده‌های سطحی":"Animated 3D engineered T cell with membrane receptors"}>
    <div className="cell-aura"/>
    <div className="cell-orbit cell-orbit-one"/><div className="cell-orbit cell-orbit-two"/>
    <div className="cell-body">
     <div className="cell-membrane"/>
     <div className="cell-surface-glow"/><div className="cell-cytoskeleton"/>
     <div className="cell-receptor receptor-one"><i/></div><div className="cell-receptor receptor-two"><i/></div><div className="cell-receptor receptor-three"><i/></div><div className="cell-receptor receptor-four"><i/></div>
     <div className="cell-cytoplasm"/>
     <div className="cell-nucleus"><span/><i/></div>
     <div className="cell-organelle organelle-one"/><div className="cell-organelle organelle-two"/><div className="cell-organelle organelle-three"/>
     <div className="cell-mito mito-one"><i/></div><div className="cell-mito mito-two"><i/></div>
     <div className="cell-vesicle vesicle-one"/><div className="cell-vesicle vesicle-two"/><div className="cell-vesicle vesicle-three"/>
     <div className="cell-ribosome ribosome-one"/><div className="cell-ribosome ribosome-two"/><div className="cell-ribosome ribosome-three"/><div className="cell-ribosome ribosome-four"/>
    </div>
    <i className="cell-particle particle-one"/><i className="cell-particle particle-two"/><i className="cell-particle particle-three"/><i className="cell-particle particle-four"/>
    <div className="cell-science-label">{fa?"سلول T مهندسی‌شده":"ENGINEERED T CELL"}<span>{fa?"گیرنده‌های سطحی · هسته · اندامک‌ها":"SURFACE RECEPTORS · NUCLEUS · ORGANELLES"}</span></div>
    <div className="visual-caption">{fa?"زیست‌شناسی سلول‌درمانی":"CELL THERAPY, IN MOTION"}<b>PCELL / CELL SCIENCE</b></div>
   </div>
  </section>
  <section className="value-strip" aria-label={fa?"قابلیت‌های کلیدی PCELL":"PCELL core capabilities"}>
   <div><i>✳</i><span>{fa?"شواهد و پژوهش علمی":"Research evidence"}</span></div>
   <div><i>⌁</i><span>{fa?"توسعه و کارآزمایی بالینی":"Clinical development"}</span></div>
   <div><i>◈</i><span>{fa?"شرکت‌ها و محصولات":"Companies & products"}</span></div>
   <div><i>↗</i><span>{fa?"بینش برای تصمیم‌گیری":"Decision intelligence"}</span></div>
  </section>
  <section className="metrics-row" aria-label="Database overview">
   <div className="metric-lead"><span>{fa?"پایگاه داده PCELL":"PCELL INDEX"}</span><b>{allItems.length.toLocaleString(fa?"fa-IR":"en-US")}</b><small>{fa?"رکورد گردآوری‌شده":"indexed records"}</small></div>
   {types.map(k=><Link className="metric-tile" key={k} href={`/${l}?type=${k}`}><span>{labels[k]}</span><b>{count(k).toLocaleString(fa?"fa-IR":"en-US")}</b><small>{fa?"رکورد":"records"} ↗</small></Link>)}
  </section>
  <IntelligencePulse items={allItems} lang={l} asOf={new Date().toISOString()} />
  <section className="module-section"><div className="section-heading"><div><span className="section-overline">INTELLIGENCE WORKSPACE</span><h2>{fa?"از داده تا بینش":"Explore the intelligence workspace"}</h2><p>{fa?"ابزارهای اصلی برای رصد اکوسیستم سلول‌درمانی":"Purpose-built views to navigate the cell therapy ecosystem."}</p></div><span className="section-index">01 / 09</span></div>
   <div className="module-grid">{modules.map((m,n)=><Link className="module-card" href={`/${l}/${m.href}`} key={m.href}><div className="module-card-top"><span className="module-icon">{m.icon}</span><span className="module-number">0{n+1}</span></div><h3>{fa?m.fa:m.en}</h3><p>{fa?m.descFa:m.descEn}</p><span className="module-arrow">↗</span></Link>)}</div>
  </section>
  <section className="feed-section"><div className="section-heading"><div><span className="section-overline">LATEST FROM THE INDEX</span><h2>{fa?"تازه‌ترین یافته‌ها":"Latest intelligence"}</h2><p>{fa?"آخرین رکوردهای ثبت‌شده در پایگاه داده":"Recently indexed records from connected sources."}</p></div><Link className="view-all" href={`/${l}/intelligence`}>{fa?"مشاهده همه":"View all"} ↗</Link></div>
   <div className="feed-filters"><Link className={!active?"filter-active":""} href={`/${l}`}>{fa?"همه":"All"}</Link>{types.map(k=><Link className={active===k?"filter-active":""} key={k} href={`/${l}?type=${k}`}>{labels[k]}</Link>)}</div>
   {items.length===0?<div className="empty-feed">{L.empty}</div>:<div className="feed-grid">{items.slice(0,12).map(i=>{const title=fa&&i.title_fa?i.title_fa:i.title_en;const sum=fa&&i.summary_fa?i.summary_fa:i.summary_en;return <article className="feed-card" key={i.id}><div className="feed-meta"><span>{labels[i.source_type]||i.source_type}</span>{i.published_at&&<time>{fmt.format(new Date(i.published_at))}</time>}</div><h3><a href={i.original_url} target="_blank" rel="noopener noreferrer">{title}</a></h3>{sum&&<p>{sum.length>220?sum.slice(0,220)+"…":sum}</p>}<div className="feed-source">{i.source_name||"PCELL INDEX"}{i.trial_phase&&<span>{i.trial_phase}</span>}</div></article>})}</div>}
  </section>
  <section className="partner-strip"><div><span className="section-overline">{fa?"همکاری با PCELL":"PARTNER WITH PCELL"}</span><h2>{fa?"به توسعه آینده سلول‌درمانی کمک کنید":"Support the future of cell therapy intelligence"}</h2><p>{fa?"برای اسپانسری، حمایت علمی یا تبلیغات هدفمند در پلتفرم با ما همکاری کنید.":"Reach a focused global audience across cell therapy research, clinical development and industry."}</p></div><div className="hero-actions"><Link href={`/${l}/newsletter`} className="primary-cta">{fa?"عضویت در خبرنامه":"Join the newsletter"} ↗</Link><Link href={`/${l}/sponsorship`} className="secondary-cta">{fa?"فرصت‌های همکاری":"Sponsorship opportunities"}</Link></div></section>
  <footer className="home-footer"><span>PCELL — GLOBAL CELL THERAPY INTELLIGENCE</span><span>{fa?"داده‌ها از منابع عمومی گردآوری می‌شوند؛ پوشش پایگاه جامع و کامل نیست.":"Public-source intelligence. Coverage is evolving and is not exhaustive."}</span></footer>
 </main>;
}
