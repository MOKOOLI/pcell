import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { langs, Lang } from "@/lib/i18n";
import { isCgtRelevantText } from "@/lib/cgt-relevance.mjs";
import OpportunitySubmissionForm from "@/components/OpportunitySubmissionForm";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

const types = ["all","job","internship","phd","postdoc","scholarship","grant","investment_project","partnership","collaboration","training"] as const;
type Opportunity = {
 id:number; opportunity_type:string; title:string; title_fa:string|null; summary:string; summary_fa:string|null;
 modalities:string[]; organization:string|null; country:string|null; remote:boolean; project_stage:string|null;
 funding_amount:string|null; funding_currency:string|null; deadline:string|null; source_url:string|null;
 application_url:string|null; contact_email:string|null; source_attribution:string|null; featured:boolean; created_at:string;
};
const labels:Record<string,{en:string;fa:string}> = {
 job:{en:"Jobs & industry roles",fa:"فرصت‌های شغلی و صنعتی"},
 phd:{en:"PhD positions",fa:"موقعیت‌های دکتری"},
 postdoc:{en:"Postdoctoral positions",fa:"موقعیت‌های پسادکتری"},
 scholarship:{en:"Scholarships & fellowships",fa:"بورسیه و فلوشیپ"},
 grant:{en:"Research grants",fa:"گرنت‌های پژوهشی"},
 investment_project:{en:"Investment-ready projects",fa:"طرح‌های آماده جذب سرمایه"},
 partnership:{en:"Industry partnerships",fa:"همکاری‌های صنعتی"},
 collaboration:{en:"Research collaborations",fa:"همکاری‌های پژوهشی"},
 training:{en:"Training & workshops",fa:"آموزش و کارگاه"},
};
const sources = [
 {name:"EURAXESS Jobs",url:"https://euraxess.ec.europa.eu/jobs/search",descEn:"Research vacancies and academic roles across Europe.",descFa:"موقعیت‌های پژوهشی و دانشگاهی در کشورهای اروپایی."},
 {name:"Nature Careers",url:"https://www.nature.com/naturecareers/jobs",descEn:"Research, biotech and life-science career listings.",descFa:"فرصت‌های شغلی پژوهش، زیست‌فناوری و علوم زیستی."},
 {name:"Science Careers",url:"https://jobs.sciencecareers.org/",descEn:"Scientific jobs across academia and industry.",descFa:"موقعیت‌های علمی در دانشگاه و صنعت."},
 {name:"jobs.ac.uk",url:"https://www.jobs.ac.uk/",descEn:"University, PhD and postdoctoral opportunities.",descFa:"فرصت‌های دانشگاهی، دکتری و پسادکتری."},
 {name:"NIH Training & Careers",url:"https://www.training.nih.gov/",descEn:"Biomedical research training and career development.",descFa:"آموزش و توسعه مسیر شغلی در پژوهش زیست‌پزشکی."},
 {name:"NIH OITE Job Listings",url:"https://www.training.nih.gov/jobs/",descEn:"Search current NIH and partner biomedical research jobs, postdoctoral roles and fellowships.",descFa:"جست‌وجوی فرصت‌های شغلی پژوهشی، پسادکتری و فلوشیپ در NIH و مراکز همکار."},
 {name:"FindAPhD",url:"https://www.findaphd.com/phds/phd.aspx",descEn:"Search advertised PhD projects and studentships by discipline, location and funding.",descFa:"جست‌وجوی پروژه‌ها و موقعیت‌های دکتری بر اساس رشته، کشور و نوع تأمین مالی."},
 {name:"EMBO Postdoctoral Fellowships",url:"https://www.embo.org/funding/fellowships-grants-and-career-support/postdoctoral-fellowships/",descEn:"Internationally mobile postdoctoral fellowships in Europe and beyond; check host-country and mobility eligibility.",descFa:"فلوشیپ پسادکتری بین‌المللی در اروپا و فراتر از آن؛ شرایط کشور میزبان و جابه‌جایی را بررسی کنید."},
 {name:"HFSP Postdoctoral Fellowships",url:"https://www.hfsp.org/funding/hfsp-funding/postdoctoral-fellowships",descEn:"Cross-disciplinary life-science postdoctoral fellowships supporting international research mobility.",descFa:"فلوشیپ پسادکتری بین‌رشته‌ای علوم زیستی با پشتیبانی از جابه‌جایی پژوهشی بین‌المللی."},
 {name:"MSCA Doctoral Networks",url:"https://marie-sklodowska-curie-actions.ec.europa.eu/actions/doctoral-networks",descEn:"PhD positions recruited by international doctoral networks; vacancies are commonly advertised through EURAXESS.",descFa:"موقعیت‌های دکتری در شبکه‌های بین‌المللی؛ آگهی‌های استخدام معمولاً در EURAXESS منتشر می‌شوند."},
 {name:"MSCA Postdoctoral Fellowships",url:"https://marie-sklodowska-curie-actions.ec.europa.eu/actions/postdoctoral-fellowships",descEn:"European and Global postdoctoral fellowships; mobility, host-country and call-specific rules apply.",descFa:"فلوشیپ‌های پسادکتری اروپایی و جهانی؛ ضوابط جابه‌جایی، کشور میزبان و فراخوان را بررسی کنید."},
 {name:"Max Planck Jobboard",url:"https://www.mpg.de/jobboard",descEn:"Research, scientific-assistant and early-career vacancies across Max Planck institutes.",descFa:"موقعیت‌های پژوهشی، دستیار علمی و فرصت‌های آغاز مسیر شغلی در مؤسسات ماکس پلانک."},
 {name:"Helmholtz Careers",url:"https://www.helmholtz.de/en/career/",descEn:"Jobs, PhD and postdoctoral opportunities across Germany's Helmholtz research centres.",descFa:"فرصت‌های شغلی، دکتری و پسادکتری در مراکز پژوهشی هلمهولتز آلمان."},
 {name:"Alexander von Humboldt Research Fellowship",url:"https://www.humboldt-foundation.de/en/apply/sponsorship-programmes/humboldt-research-fellowship",descEn:"Research fellowships hosted by German institutions; check current call status and eligibility before applying.",descFa:"فلوشیپ پژوهشی با میزبانی مؤسسات آلمان؛ وضعیت فراخوان و شرایط احراز را پیش از درخواست بررسی کنید."},
 {name:"Wellcome Research Funding",url:"https://wellcome.org/research-funding",descEn:"Research funding schemes across career stages; geography and institutional eligibility differ by scheme.",descFa:"طرح‌های حمایت پژوهشی برای مراحل مختلف مسیر علمی؛ شرایط جغرافیایی و سازمان میزبان در هر طرح متفاوت است."},
 {name:"UKRI Funding Finder",url:"https://www.ukri.org/opportunity/",descEn:"Current UK research and innovation calls; many schemes require an eligible UK organisation.",descFa:"فراخوان‌های پژوهش و نوآوری بریتانیا؛ بسیاری از طرح‌ها به سازمان واجد شرایط در UK نیاز دارند."},
 {name:"DFG Funding Opportunities",url:"https://www.dfg.de/en/research-funding/funding-opportunities",descEn:"German Research Foundation programmes, fellowships and collaboration schemes; host-institution rules apply.",descFa:"برنامه‌های بنیاد پژوهش آلمان، فلوشیپ‌ها و طرح‌های همکاری؛ ضوابط مؤسسه میزبان اعمال می‌شود."},
 {name:"EURAXESS Funding",url:"https://euraxess.ec.europa.eu/funding",descEn:"Research funding, fellowships and mobility opportunities.",descFa:"حمایت پژوهشی، فلوشیپ و فرصت‌های جابه‌جایی علمی."},
 {name:"EU Funding & Tenders",url:"https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/home",descEn:"Official European calls and collaborative project funding.",descFa:"فراخوان‌های رسمی و تأمین مالی پروژه‌های مشارکتی اروپا."},
 {name:"NIH RePORTER",url:"https://reporter.nih.gov/",descEn:"Search funded biomedical research projects and investigators.",descFa:"جست‌وجوی پروژه‌های پژوهشی زیست‌پزشکی تأمین‌مالی‌شده."},
 {name:"Grants.gov",url:"https://www.grants.gov/",descEn:"US federal grant opportunities; check eligibility and geography.",descFa:"فراخوان‌های گرنت فدرال آمریکا؛ شرایط و محدودیت جغرافیایی را بررسی کنید."},
 {name:"EIC Accelerator",url:"https://eic.ec.europa.eu/eic-funding-opportunities/eic-accelerator_en",descEn:"European innovation funding for eligible high-risk projects and SMEs.",descFa:"حمایت نوآوری اروپا برای طرح‌ها و شرکت‌های واجد شرایط."},
 {name:"EU Funding & Tenders REST API",url:"https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/support/apis",descEn:"Official public REST APIs for EU calls, topics, organisations, partner searches and project results.",descFa:"APIهای REST عمومی کمیسیون اروپا برای فراخوان‌ها، موضوعات، سازمان‌ها، جست‌وجوی شریک و نتایج پروژه‌ها."},
 {name:"Grants.gov API Guide",url:"https://www.grants.gov/api/api-guide",descEn:"Official API documentation; public search2 and fetchOpportunity endpoints do not require authentication.",descFa:"مستندات رسمی API؛ مسیرهای عمومی search2 و fetchOpportunity به احراز هویت نیاز ندارند."},
 {name:"NIH RePORTER API",url:"https://api.reporter.nih.gov/",descEn:"Official APIs for funded research projects and publication search.",descFa:"APIهای رسمی برای پروژه‌های تأمین‌مالی‌شده و جست‌وجوی مقالات."},
];

async function loadOpportunities(type:string):Promise<{items:Opportunity[];available:boolean}> {
 if(!process.env.DATABASE_URL) return {items:[],available:false};
 try {
  const sql=neon(process.env.DATABASE_URL);
  const rows=type==="all" ? await sql`SELECT id,opportunity_type,title,title_fa,summary,summary_fa,modalities,organization,country,remote,project_stage,funding_amount::text,funding_currency,deadline,source_url,application_url,contact_email,source_attribution,featured,created_at FROM pcell_opportunities WHERE status='published' AND (deadline IS NULL OR deadline >= now()-interval '30 days') ORDER BY featured DESC,deadline ASC NULLS LAST,created_at DESC LIMIT 100` : await sql`SELECT id,opportunity_type,title,title_fa,summary,summary_fa,modalities,organization,country,remote,project_stage,funding_amount::text,funding_currency,deadline,source_url,application_url,contact_email,source_attribution,featured,created_at FROM pcell_opportunities WHERE status='published' AND opportunity_type=${type} AND (deadline IS NULL OR deadline >= now()-interval '30 days') ORDER BY featured DESC,deadline ASC NULLS LAST,created_at DESC LIMIT 100`;
  return {items:rows.filter((row)=>isCgtRelevantText([row.title,row.title_fa,row.summary,row.summary_fa,(row.modalities||[]).join(" ")].filter(Boolean).join(" "))) as Opportunity[],available:true};
 } catch { return {items:[],available:false}; }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/opportunities",
    titleFa: "فرصت‌های شغلی، تحصیلی و سرمایه‌گذاری سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Cell & Gene Therapy Careers, Academic & Investment Opportunities | PCELL",
    descriptionFa: "فرصت‌های شغلی، دکتری، پسادکتری، بورسیه، گرنت، همکاری صنعتی و طرح‌های آماده جذب سرمایه در حوزه سلول‌درمانی و ژن‌درمانی.",
    descriptionEn: "Discover cell and gene therapy jobs, PhD and postdoc roles, scholarships, grants, partnerships and investment-ready projects.",
  });
}

export default async function Opportunities({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<{type?:string;organization?:string}>}) {
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();
 const fa=lang==="fa";const sp=await searchParams;const selected=types.includes((sp.type||"all") as typeof types[number])?(sp.type||"all"):"all";const defaultOrganization=(sp.organization||"").trim().slice(0,200);
 const {items,available}=await loadOpportunities(selected);
 const fmt=new Intl.DateTimeFormat(fa?"fa-IR":"en-US",{dateStyle:"medium"});
 const money=(amount:string|null,currency:string|null)=>amount?new Intl.NumberFormat(fa?"fa-IR":"en-US",{style:"currency",currency:currency||"USD",maximumFractionDigits:0}).format(Number(amount)):null;
 const typeLabel=(type:string)=>labels[type]?.[fa?"fa":"en"]||type;
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header">
   <div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link>
    <p className="eyebrow">PCELL / CAREERS · ACADEMIA · CAPITAL · PARTNERSHIPS</p>
    <h1>{fa?"مرکز فرصت‌های سلول‌درمانی و ژن‌درمانی":"Cell & Gene Therapy Opportunity Exchange"}</h1>
    <p className="intel-sub">{fa?"یک نقطه ورود برای متخصصان، دانشجویان، پژوهشگران، شرکت‌ها و سرمایه‌گذاران: شغل، اپلای، گرنت، همکاری و طرح‌های آماده سرمایه‌گذاری.":"One entry point for scientists, students, clinicians, companies and investors: jobs, academic applications, grants, partnerships and investment-ready projects."}</p>
   </div><Link className="intel-lang" href={`/${fa?"en":"fa"}/opportunities`}>{fa?"English":"فارسی"}</Link>
  </header>
  <section className="intel-stats">
   <div><span>{fa?"فرصت‌های منتشرشده":"Published opportunities"}</span><strong>{items.length}</strong></div>
   <div><span>{fa?"حوزه تخصصی":"Scope"}</span><strong>CGT only</strong></div>
   <div><span>{fa?"ثبت پیشنهاد":"Submissions"}</span><strong>{fa?"با بررسی علمی":"Editorial review"}</strong></div>
  </section>
  <section className="intel-record" style={{marginTop:24}}>
   <h2>{fa?"دسته‌بندی فرصت‌ها":"Explore by opportunity type"}</h2>
   <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}>
    {types.map(type=><Link key={type} className="intel-lang" href={type==="all"?`/${lang}/opportunities`:`/${lang}/opportunities?type=${type}`} aria-current={selected===type?"page":undefined}>{type==="all"?(fa?"همه فرصت‌ها":"All opportunities"):typeLabel(type)}</Link>)}
   </div>
  </section>
  <section style={{marginTop:24}}>
   <div className="intel-section-head"><div><p className="eyebrow">CURATED OPPORTUNITY BOARD</p><h2>{fa?"فرصت‌های ثبت‌شده در PCELL":"PCELL opportunity board"}</h2></div></div>
   {!available?<p className="intel-record">{fa?"پایگاه فرصت‌ها هنوز در Production راه‌اندازی نشده است. پس از اجرای migration جدید، ارسال و نمایش فرصت‌ها فعال می‌شود.":"The opportunity database is not ready yet. Apply the new migration to enable reviewed submissions and listings."}</p>:items.length===0?<p className="intel-record">{fa?"هنوز فرصت منتشرشده‌ای در این دسته ثبت نشده است. از منابع رسمی زیر جست‌وجو کنید یا یک فرصت معتبر پیشنهاد دهید.":"No reviewed opportunities are published in this category yet. Search the official sources below or submit a verifiable opportunity."}</p>:<div className="company-grid">{items.map(item=><article className="intel-record" key={item.id}>
    <p className="eyebrow">{typeLabel(item.opportunity_type)}{item.featured?" · FEATURED":""}</p>
    <h3>{fa&&item.title_fa?item.title_fa:item.title}</h3>
    <p>{fa&&item.summary_fa?item.summary_fa:item.summary}</p>
    <p className="intel-sub">{[item.organization,item.country,item.remote?(fa?"دورکار / بین‌المللی":"Remote / international"):null,item.project_stage].filter(Boolean).join(" · ")}</p>
    {item.source_attribution&&<p className="intel-sub">{item.source_attribution}</p>}
    <p className="intel-sub">{(item.modalities||[]).join(" · ")}{item.funding_amount? " · "+money(item.funding_amount,item.funding_currency):""}{item.deadline?" · "+(fa?"مهلت: ":"Deadline: ")+fmt.format(new Date(item.deadline)):""}</p>
    <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>{item.application_url&&<a href={item.application_url} target="_blank" rel="noopener noreferrer">{fa?"درخواست / جزئیات":"Apply / details"} ↗</a>}{item.source_url&&<a href={item.source_url} target="_blank" rel="noopener noreferrer">{fa?"منبع":"Source"} ↗</a>}{item.contact_email&&<a href={`mailto:${item.contact_email}`}>{fa?"تماس":"Contact"}</a>}</div>
   </article>)}</div>}
  </section>
  <section style={{marginTop:30}}>
   <p className="eyebrow">GLOBAL DISCOVERY SOURCES · EXTERNAL LINKS</p>
   <h2>{fa?"منابع رسمی برای جست‌وجوی فرصت‌های جهانی":"Official global opportunity discovery sources"}</h2>
   <p className="intel-sub">{fa?"این پیوندها درگاه‌های بیرونی برای کشف فرصت‌های شغلی و تحصیلی هستند و به‌معنای تأیید فرصت توسط PCELL نیستند. NIH RePORTER و Grants.gov در داشبوردهای تأمین مالی PCELL استفاده می‌شوند، اما این تابلو هنوز آگهی‌های شغلی و دکتری را خودکار وارد نمی‌کند؛ انتشار هر پیشنهاد نیازمند بررسی منبع و ارتباط آن با CGT است.":"These external portals help users discover roles and academic opportunities; they are not PCELL-verified listings. NIH RePORTER and Grants.gov feed separate PCELL funding dashboards, but this board does not yet auto-import external job or PhD postings. Every submitted listing still requires source and CGT-relevance review."}</p>
   <div className="company-grid">{sources.map(source=><article className="intel-record" key={source.name}><h3>{source.name}</h3><p>{fa?source.descFa:source.descEn}</p><a href={source.url} target="_blank" rel="noopener noreferrer">{fa?"ورود به منبع رسمی":"Open official source"} ↗</a></article>)}</div>
  </section>
  <OpportunitySubmissionForm fa={fa} defaultType={selected==="all"?"job":selected} defaultOrganization={defaultOrganization}/>
  <p className="intel-sub" style={{marginTop:20}}>{fa?"PCELL فرصت‌ها را تأیید مالی، تضمین استخدام، ارزیابی سرمایه‌گذاری یا توصیه حقوقی/مهاجرتی تلقی نمی‌کند. پیش از هر اقدام، منبع اصلی، صلاحیت جغرافیایی، مهلت و شرایط را بررسی کنید.":"PCELL publication is not a guarantee of funding, employment, investment quality or immigration eligibility. Verify the original source, geography, deadlines and terms before acting."}</p>
 </main>;
}
