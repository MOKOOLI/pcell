import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import styles from "./platform.module.css";

type Card = { href: string; icon: string; title: string; description: string };
const content = {
  fa: {
    eyebrow: "PCELL INTELLIGENCE PLATFORM",
    title: "از داده‌های پراکنده تا تصمیم‌های قابل دفاع در سلول‌درمانی و ژن‌درمانی",
    intro: "یک فضای هوشمندی تخصصی برای پژوهشگران، مراکز درمانی، توسعه‌دهندگان درمان، تولیدکنندگان GMP و تصمیم‌گیران صنعت؛ با پیوند میان شواهد علمی، کارآزمایی‌ها، شرکت‌ها، فناوری، تولید و سرمایه.",
    primary: "کاوش اطلس جهانی",
    secondary: "درخواست همکاری سازمانی",
    trustTitle: "اعتمادپذیری، بخشی از خود محصول است",
    trust: ["هر رکورد تا حد امکان به منبع اصلی و شناسه مرجع پیوند دارد.", "تاریخ انتشار، زمان گردآوری، وضعیت منبع و محدودیت پوشش باید از هم تفکیک شوند.", "داده رسمی، استخراج ماشینی و تحلیل هوش مصنوعی یکسان تلقی نمی‌شوند.", "نبود داده به معنی نبود فعالیت نیست؛ پوشش ناقص و داده قدیمی صریحاً اعلام می‌شود.", "اطلاعات عمومی بدون مجوز بازفروش، به‌عنوان دیتاست تجاری فروخته نخواهد شد."],
    domainsTitle: "یک اکوسیستم، چند لایه تصمیم‌سازی",
    domainsIntro: "ماژول‌های زیر در محصول موجودند؛ هر صفحه دامنه، داده و محدودیت پوشش خودش را نمایش می‌دهد.",
    domains: [
      {href:"/atlas",icon:"◎",title:"اطلس جهانی مراکز و مطالعات",description:"کاوش کشورها، مراکز مطالعه، شهرها، فازها و وضعیت جذب؛ با نمای جزئیات هر سایت."},
      {href:"/competitive-intelligence",icon:"⌁",title:"رادار هوشمندی رقابتی",description:"مقایسه شرکت‌ها، فناوری‌ها، نشانه‌های خط توسعه، تغییرات مطالعات و روابط شواهدی."},
      {href:"/companies",icon:"◈",title:"پرونده شرکت‌ها و محصولات",description:"بررسی حامیان، رکوردهای بالینی، محصولات، شواهد و ارتباطات سازمانی."},
      {href:"/manufacturing",icon:"⚙",title:"تولید، GMP، CMC و CDMO",description:"پایش سیگنال‌های تولید سلولی و ژنی، توسعه فرایند، ظرفیت‌سازی و زنجیره تأمین؛ بدون ادعای ممیزی GMP."},
      {href:"/investments",icon:"↗",title:"سرمایه‌گذاری و معاملات",description:"رصد سیگنال‌های تأمین مالی، سرمایه‌گذاران، مشارکت‌ها و معاملات با تفکیک موارد تأییدشده و سرنخ‌ها."},
      {href:"/funding",icon:"＄",title:"گرنت و منابع تأمین مالی",description:"تفکیک فراخوان‌های باز از جوایز تاریخی، همراه با مهلت، منبع و شرایط اعلام‌شده."},
      {href:"/molecular",icon:"⌬",title:"گراف دانش زیستی",description:"پیوند اکتشافی ژن، پروتئین، مسیر، بیماری، هدف درمانی، محصول، پتنت و مطالعه."},
      {href:"/trial-intelligence",icon:"▤",title:"هوشمندی پیامدهای بالینی",description:"بررسی پیامدها، همکاران، تغییرات رجیستری و شواهد ثبت‌شده در مطالعات."},
      {href:"/scientists",icon:"♙",title:"شبکه پژوهشگران و مراکز",description:"کشف متخصصان، سازمان‌ها، پروفایل علمی و مسیرهای همکاری."},
      {href:"/alerts",icon:"◉",title:"پایش و هشدار تغییرات",description:"پیگیری تغییرات مطالعات و تحولات حوزه‌های منتخب."},
      {href:"/patents",icon:"⌑",title:"پتنت و فناوری",description:"مرور خانواده‌های پتنت و پیوندهای صریح با مطالعات و فناوری‌ها."},
      {href:"/regulatory",icon:"⚖",title:"رگولاتوری و ایمنی",description:"مرور سیگنال‌های مقرراتی و ایمنی با ارجاع به منابع رسمی."}
    ] as Card[],
    workflowTitle: "از جست‌وجو تا خروجی حرفه‌ای",
    workflow: [
      {n:"01",title:"کشف و فیلتر",text:"بر اساس فناوری، بیماری، هدف، کشور، شرکت، فاز و وضعیت مطالعه."},
      {n:"02",title:"مقایسه و اعتبارسنجی",text:"مقایسه دامنه‌ها با منشأ داده، زمان به‌روزرسانی و محدودیت‌های روشن."},
      {n:"03",title:"تصمیم و اقدام",text:"ساخت گزارش سفارشی، ارزیابی امکان‌سنجی، نقشه رقبا یا درخواست همکاری."}
    ],
    plansTitle:"مدل دسترسی و درآمد پایدار",
    plansIntro:"دسترسی پایه به اطلاعات عمومی حفظ می‌شود. ارزش تجاری PCELL از تحلیل عمیق، ابزارهای حرفه‌ای، داده اعتبارسنجی‌شده و خدمات تخصصی ایجاد خواهد شد.",
    plans: [
      {name:"Explorer",tag:"رایگان",items:["اطلس عمومی و صفحات پایه","جست‌وجوی عمومی و پیوند منابع","مشاهده محدودیت و تازگی داده‌ها"],cta:"شروع کاوش",href:"/atlas"},
      {name:"Intelligence Pro",tag:"دسترسی حرفه‌ای",items:["فیلترها و مقایسه‌های پیشرفته","فهرست‌های پایش و هشدارهای شخصی","خروجی گزارش و تحلیل روند","داشبوردهای تخصصی حوزه درمان"],cta:"درخواست دسترسی آزمایشی",href:"/contact"},
      {name:"Enterprise",tag:"سازمانی",items:["داشبورد و گزارش سفارشی","چندکاربره و گردش‌کار تیمی","ارزیابی کشور، مرکز و رقبا","API سازمانی فقط برای داده مجاز"],cta:"گفت‌وگوی سازمانی",href:"/partners"}
    ],
    servicesTitle:"خدمات پژوهشی و صنعتی",
    services: ["گزارش جامع رقبا و خط توسعه درمانی","ارزیابی اولیه کشور و مرکز برای توسعه بالینی","نقشه ظرفیت تولید، GMP، CMC و CDMO","ارزیابی فناوری، پتنت و فرصت همکاری","گزارش بازار، سرمایه‌گذاری و فرصت‌های تأمین مالی"],
    servicesNote:"هر پروژه پس از تعیین دامنه، منابع مجاز، روش‌شناسی، زمان و هزینه پیشنهادی، جداگانه بررسی می‌شود؛ هیچ خدمت یا قیمت ثابتی بدون توافق اعلام نمی‌شود.",
    academyTitle:"دانش، شبکه و فرصت",
    academyText:"آکادمی تخصصی، رویدادها، فرصت‌های شغلی و پژوهشی، شبکه متخصصان و همکاری‌های علمی، لایه اجتماعی و آموزشی اکوسیستم را تکمیل می‌کنند.",
    academyCta:"ورود به آکادمی",
    finalTitle:"برای یک پروژه واقعی CGT به چه تصمیمی نیاز دارید؟",
    finalText:"مسئله، حوزه درمانی یا نیاز سازمانی خود را با ما مطرح کنید تا دامنه داده و خروجی مناسب مشخص شود.",
    finalCta:"ارتباط با PCELL",
    note:"وضعیت فعلی: ماژول‌های عمومی از مسیرهای بالا قابل استفاده‌اند. بسته‌های Pro/Enterprise، پرداخت آنلاین و API تجاری هنوز به‌عنوان سرویس فروشی فعال نشده‌اند؛ فعال‌سازی آن‌ها به اعتبارسنجی تقاضا، مجوز داده، امنیت، قرارداد و زیرساخت کم‌هزینه نیاز دارد."
  },
  en: {
    eyebrow: "PCELL INTELLIGENCE PLATFORM",
    title: "From fragmented data to defensible decisions in cell and gene therapy",
    intro: "A specialist intelligence workspace for researchers, clinical centres, therapy developers, GMP manufacturers and industry decision-makers—connecting scientific evidence, trials, companies, technologies, manufacturing and capital.",
    primary: "Explore the global atlas",
    secondary: "Request an enterprise conversation",
    trustTitle: "Trust is part of the product",
    trust: ["Records link to original sources and registry identifiers wherever available.", "Publication dates, retrieval timestamps, source status and coverage limits are kept distinct.", "Official records, machine-extracted data and AI analysis are not presented as equivalent.", "Missing data is not interpreted as absence of activity; incomplete or stale coverage is disclosed.", "Public data will not be resold without the required redistribution rights."],
    domainsTitle: "One ecosystem, multiple decision layers",
    domainsIntro: "The modules below already exist in the product; each domain page reports its own data and coverage limitations.",
    domains: [
      {href:"/atlas",icon:"◎",title:"Global site & study atlas",description:"Explore countries, trial sites, cities, phases and recruitment status, with site-level details."},
      {href:"/competitive-intelligence",icon:"⌁",title:"Competitive intelligence radar",description:"Compare companies, modalities, pipeline signals, study changes and evidence relationships."},
      {href:"/companies",icon:"◈",title:"Company & product dossiers",description:"Review sponsors, clinical records, products, evidence and organization links."},
      {href:"/manufacturing",icon:"⚙",title:"Manufacturing, GMP, CMC & CDMOs",description:"Monitor cell/gene manufacturing, process development, capacity and supply-chain signals—not a GMP audit."},
      {href:"/investments",icon:"↗",title:"Investment & deal radar",description:"Track financing, investors, partnerships and transaction signals, distinguishing verified facts from leads."},
      {href:"/funding",icon:"＄",title:"Grants & funding",description:"Separate open calls from historical awards, with source, deadline and published eligibility."},
      {href:"/molecular",icon:"⌬",title:"Biological knowledge graph",description:"Explore links among genes, proteins, pathways, diseases, targets, products, patents and trials."},
      {href:"/trial-intelligence",icon:"▤",title:"Clinical outcome intelligence",description:"Review outcomes, collaborators, registry changes and reported study evidence."},
      {href:"/scientists",icon:"♙",title:"Researcher & centre network",description:"Discover experts, organizations, scientific profiles and collaboration pathways."},
      {href:"/alerts",icon:"◉",title:"Change monitoring & alerts",description:"Follow changes in registered studies and selected areas of the ecosystem."},
      {href:"/patents",icon:"⌑",title:"Patent & technology intelligence",description:"Review patent families and explicit links to studies and technologies."},
      {href:"/regulatory",icon:"⚖",title:"Regulatory & safety",description:"Review regulatory and safety signals with links to official sources."}
    ] as Card[],
    workflowTitle: "From discovery to professional output",
    workflow: [
      {n:"01",title:"Discover & filter",text:"By modality, disease, target, country, company, phase and study status."},
      {n:"02",title:"Compare & validate",text:"Compare domains with provenance, update timing and explicit limitations."},
      {n:"03",title:"Decide & act",text:"Request a custom report, feasibility review, competitor map or collaboration."}
    ],
    plansTitle:"Access model & sustainable revenue",
    plansIntro:"Basic access to public information remains open. PCELL's commercial value comes from deeper analysis, professional workflows, validated data and specialist services.",
    plans: [
      {name:"Explorer",tag:"Free",items:["Public atlas and core pages","Public search and source links","Data freshness and coverage notes"],cta:"Start exploring",href:"/atlas"},
      {name:"Intelligence Pro",tag:"Professional access",items:["Advanced filters and comparisons","Saved watchlists and personal alerts","Report exports and trend analysis","Specialist therapeutic dashboards"],cta:"Request pilot access",href:"/contact"},
      {name:"Enterprise",tag:"Organizations",items:["Custom dashboards and reports","Multi-user team workflows","Country, site and competitor assessments","Enterprise API for authorized data only"],cta:"Talk to our team",href:"/partners"}
    ],
    servicesTitle:"Research & industry services",
    services: ["Competitive and therapy-pipeline landscape reports","Initial country and clinical-site feasibility assessments","Manufacturing, GMP, CMC and CDMO capability mapping","Technology, patent and collaboration opportunity assessments","Market, investment and funding opportunity reports"],
    servicesNote:"Each engagement is scoped separately, including permitted sources, methodology, deliverables, timeline and a proposed fee. No fixed service or price is represented without agreement.",
    academyTitle:"Knowledge, network & opportunities",
    academyText:"The specialist academy, events, jobs and research opportunities, expert network and scientific collaborations complete the ecosystem's learning and community layer.",
    academyCta:"Explore the academy",
    finalTitle:"What CGT decision are you trying to make?",
    finalText:"Tell us your research question, therapeutic area or organizational need so we can define the right evidence scope and deliverable.",
    finalCta:"Contact PCELL",
    note:"Current status: public modules are available through the links above. Pro/Enterprise packages, online payments and a commercial API are not yet active paid services; activation requires validated demand, data rights, security, agreements and a low-cost operating model."
  }
} as const;

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "پلتفرم هوشمندی PCELL | سلول‌درمانی و ژن‌درمانی" : "PCELL Intelligence Platform | Cell & Gene Therapy",
    description: fa ? "اطلس، هوشمندی رقابتی، تولید GMP و CMC، سرمایه‌گذاری، گراف دانش و خدمات تخصصی سلول‌درمانی و ژن‌درمانی." : "A connected cell and gene therapy intelligence platform for evidence, trials, manufacturing, competitive analysis and enterprise research services.",
    alternates: { canonical: `/${lang}/platform`, languages: { fa: "/fa/platform", en: "/en/platform" } }
  };
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return localizedPageMetadata({ lang, path: "/platform", titleFa: "پلتفرم هوشمندی جهانی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Global Cell & Gene Therapy Intelligence Platform | PCELL", descriptionFa: "معرفی پلتفرم PCELL برای پیوند شواهد علمی، کارآزمایی‌ها، شرکت‌ها، فناوری، تولید، سرمایه‌گذاری و فرصت‌های پژوهشی.", descriptionEn: "Discover PCELL's intelligence platform connecting scientific evidence, clinical trials, companies, technologies, manufacturing, investment and research opportunities." });
}

export default async function PlatformPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const copy = content[lang as Lang];
  return <main className={styles.page} dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className={styles.hero}>
      <Link href={`/${lang}`} className={styles.back}>← {fa ? "داشبورد اصلی" : "Main dashboard"}</Link>
      <p className={styles.eyebrow}>{copy.eyebrow}</p>
      <h1>{copy.title}</h1>
      <p className={styles.intro}>{copy.intro}</p>
      <div className={styles.actions}>
        <Link className={styles.primary} href={`/${lang}/atlas`}>{copy.primary}</Link>
        <Link className={styles.secondary} href={`/${lang}/partners`}>{copy.secondary}</Link>
        <Link className={styles.secondary} href={`/${lang}/industry`}>{fa ? "اکوسیستم صنعت و کسب‌وکار" : "Industry & business ecosystem"}</Link>
      </div>
    </header>
    <section className={styles.trust}>
      <h2>{copy.trustTitle}</h2>
      <ul>{copy.trust.map((item) => <li key={item}>{item}</li>)}</ul>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHead}><p className={styles.eyebrow}>INTELLIGENCE DOMAINS</p><h2>{copy.domainsTitle}</h2><p>{copy.domainsIntro}</p></div>
      <div className={styles.grid}>{copy.domains.map((item) => <Link className={styles.domain} href={`/${lang}${item.href}`} key={item.href}>
        <span className={styles.icon}>{item.icon}</span><h3>{item.title}</h3><p>{item.description}</p><span className={styles.open}>{fa ? "مشاهده ماژول ←" : "Open module →"}</span>
      </Link>)}</div>
    </section>
    <section className={styles.workflow}>
      <div className={styles.sectionHead}><p className={styles.eyebrow}>DECISION WORKFLOW</p><h2>{copy.workflowTitle}</h2></div>
      <div className={styles.steps}>{copy.workflow.map((item) => <article key={item.n}><span>{item.n}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHead}><p className={styles.eyebrow}>ACCESS & VALUE</p><h2>{copy.plansTitle}</h2><p>{copy.plansIntro}</p></div>
      <div className={styles.plans}>{copy.plans.map((plan, index) => <article className={index === 1 ? styles.featuredPlan : styles.plan} key={plan.name}>
        <span className={styles.planTag}>{plan.tag}</span><h3>{plan.name}</h3><ul>{plan.items.map((item) => <li key={item}>{item}</li>)}</ul>
        <Link className={index === 0 ? styles.secondary : styles.primary} href={`/${lang}${plan.href}`}>{plan.cta}</Link>
      </article>)}</div>
    </section>
    <section className={styles.services}>
      <div><p className={styles.eyebrow}>SPECIALIST SERVICES</p><h2>{copy.servicesTitle}</h2><ul>{copy.services.map((item) => <li key={item}>{item}</li>)}</ul><p className={styles.serviceNote}>{copy.servicesNote}</p></div>
      <aside><span className={styles.icon}>✧</span><h3>{copy.academyTitle}</h3><p>{copy.academyText}</p><Link className={styles.secondary} href={`/${lang}/academy`}>{copy.academyCta}</Link></aside>
    </section>
    <section className={styles.finalCta}><h2>{copy.finalTitle}</h2><p>{copy.finalText}</p><Link className={styles.primary} href={`/${lang}/contact`}>{copy.finalCta}</Link></section>
    <p className={styles.note}>{copy.note}</p>
  </main>;
}
