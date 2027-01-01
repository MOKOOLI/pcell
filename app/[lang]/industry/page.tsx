import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import styles from "./industry.module.css";

type Item = { id: string; href: string; title: string; description: string; offer: string; action: string };
const copy = {
  fa: {
    eyebrow: "PCELL INDUSTRY & BUSINESS ECOSYSTEM",
    title: "زیرساخت هوشمندی برای صنعت سلول‌درمانی و ژن‌درمانی",
    intro: "از انتخاب شریک تولید و ارزیابی آمادگی GMP تا تأمین‌کنندگان، زنجیره سرد، سرمایه‌گذاری و آموزش تخصصی؛ یک نقطه شروع منسجم برای تصمیم‌های صنعتی و همکاری‌های B2B در اکوسیستم CGT.",
    primary: "درخواست همکاری صنعتی",
    secondary: "مشاهده پلتفرم هوشمندی",
    proof: "شش مسیر مکمل برای تبدیل داده و تخصص به همکاری صنعتی",
    items: [
      {id:"cdmo",href:"/manufacturing",title:"شبکه مراکز GMP، CDMO و تولید",description:"کشف و مقایسه مراکز تولید سلولی و ژنی، ظرفیت‌های اعلام‌شده، خدمات توسعه فرایند، QC، Cryopreservation و Tech Transfer.",offer:"پروفایل سازمانی · معرفی ظرفیت · گزارش مقایسه مراکز",action:"کاوش تولید و CDMO"},
      {id:"quality",href:"/regulatory",title:"ارزیابی آمادگی GMP، QC و CMC",description:"چارچوب خودارزیابی برای کیفیت، فرایند، اعتبارسنجی، مستندسازی، کنترل آلودگی و آمادگی انتقال فناوری؛ همراه با مسیر ارجاع به متخصص.",offer:"گزارش شکاف · ارزیابی اولیه · پروژه تخصصی",action:"بررسی راهنمای GMP و مقررات"},
      {id:"market",href:"/partners",title:"بازار B2B تأمین‌کنندگان و تجهیزات",description:"اتصال مراکز به تأمین‌کنندگان مواد اولیه، کیت‌ها، سامانه‌های بسته پردازش، تجهیزات QC، انجماد و نگهداری؛ با درخواست استعلام قیمت و بررسی فنی.",offer:"پروفایل تأمین‌کننده · درخواست RFQ · معرفی تجاری",action:"ثبت درخواست همکاری"},
      {id:"capital",href:"/investments",title:"هوشمندی سرمایه‌گذاری و مشارکت",description:"پایش شرکت‌ها، خطوط توسعه، تأمین مالی، سرمایه‌گذاران، قراردادها و همکاری‌های صنعتی؛ با تفکیک اطلاعات تأییدشده از سرنخ‌های نیازمند بررسی.",offer:"گزارش بازار · نقشه رقبا · تحلیل فرصت",action:"کاوش رادار سرمایه‌گذاری"},
      {id:"cold",href:"/delivery",title:"زنجیره سرد و لجستیک درمان‌های پیشرفته",description:"نقشه قابلیت‌های حمل و نگهداری کرایوژنیک، پایش دما، Chain of Identity، Chain of Custody و الزامات تحویل محصولات حساس.",offer:"نقشه ارائه‌دهندگان · ارزیابی زنجیره · درخواست پایلوت",action:"بررسی فناوری‌های انتقال و تحویل"},
      {id:"academy",href:"/academy",title:"آکادمی صنعتی و آموزش تخصصی",description:"مسیرهای آموزشی GMP، QC، Potency Assays، CMC، Aseptic Processing، Cryopreservation و Tech Transfer برای تیم‌های علمی و صنعتی.",offer:"دوره تخصصی · کارگاه سازمانی · همکاری مدرس",action:"ورود به آکادمی PCELL"}
    ] as Item[],
    workflowTitle:"فرایند همکاری با PCELL",
    workflow:[
      {n:"01",title:"تعریف نیاز",text:"نیاز فنی، نوع محصول، مرحله توسعه، کشور، ظرفیت و محدودیت‌های پروژه مشخص می‌شود."},
      {n:"02",title:"کشف و بررسی شواهد",text:"گزینه‌ها از منابع عمومی و اطلاعات ارائه‌شده استخراج می‌شوند؛ منشأ، تاریخ و موارد تأییدنشده جداگانه نمایش داده می‌شوند."},
      {n:"03",title:"گزارش و اتصال",text:"خروجی متناسب با دامنه پروژه تهیه و در صورت تمایل، مسیر ارتباط با ارائه‌دهنده یا متخصص آغاز می‌شود."}
    ],
    revenueTitle:"مدل کسب‌وکار شفاف و مرحله‌ای",
    revenue:[
      {name:"دسترسی پایه",text:"کاوش عمومی و پیوند به منابع اصلی؛ بدون قفل‌کردن اطلاعات عمومی ضروری."},
      {name:"خدمات حرفه‌ای",text:"گزارش‌های تخصصی، مقایسه مراکز، ارزیابی اولیه و تحلیل بازار با دامنه و هزینه توافق‌شده."},
      {name:"خدمات سازمانی",text:"داشبورد اختصاصی، پایش رقبا، نقشه ظرفیت و گردش‌کار چندکاربره پس از اعتبارسنجی تقاضا."},
      {name:"شبکه تجاری",text:"پروفایل ویژه، درخواست استعلام و معرفی شفاف خریدار و تأمین‌کننده با افشای هرگونه رابطه تجاری."}
    ],
    pilotTitle:"برنامه راه‌اندازی ۹۰ روزه",
    pilot:["ساخت دایرکتوری اولیه مراکز، CDMO و تأمین‌کنندگان با منبع و تاریخ بررسی","تعریف فیلدهای استاندارد ظرفیت، مدالیته، خدمات، گواهی‌ها و محدوده جغرافیایی","راه‌اندازی فرم درخواست همکاری صنعتی و RFQ؛ بدون تراکنش یا خرید خودکار","تهیه یک گزارش نمونه مقایسه مراکز و یک گزارش آمادگی GMP/CMC","مصاحبه با مشتریان بالقوه و اجرای پایلوت محدود برای سنجش تمایل به پرداخت"],
    trustTitle:"مرزهای اعتماد و اعتبارسنجی",
    trust:["نمایش پروفایل یا ادعای شرکت به‌معنی تأیید صلاحیت، ممیزی یا توصیه PCELL نیست.","وضعیت هر فیلد با برچسب منبع‌دار، خوداظهاری، تأییدنشده یا نیازمند به‌روزرسانی مشخص می‌شود.","PCELL گواهی رسمی GMP، مجوز رگولاتوری یا مشاوره حقوقی صادر نمی‌کند.","داده عمومی بدون مجوز بازفروش به‌عنوان دیتاست اختصاصی فروخته نمی‌شود.","اطلاعات بیمار، داده شخصی حساس یا پرونده درمانی وارد این بازار نمی‌شود."],
    ctaTitle:"نیاز صنعتی یا پیشنهاد همکاری دارید؟",
    ctaText:"برای معرفی مرکز، ثبت توانمندی، درخواست ارزیابی، استعلام یا طراحی پایلوت صنعتی با تیم PCELL ارتباط بگیرید.",
    cta:"شروع گفت‌وگوی صنعتی",
    status:"وضعیت راه‌اندازی: این صفحه نقشه محصول و درگاه درخواست همکاری است. بازار تراکنشی، پرداخت آنلاین، گواهی‌دهی GMP و اشتراک‌های پولی هنوز فعال اعلام نمی‌شوند؛ هر خدمت پس از بررسی ظرفیت، منابع، قرارداد، امنیت و مجوزهای لازم راه‌اندازی خواهد شد."
  },
  en: {
    eyebrow:"PCELL INDUSTRY & BUSINESS ECOSYSTEM",
    title:"An intelligence layer for the cell and gene therapy industry",
    intro:"From CDMO discovery and GMP readiness to suppliers, cold-chain logistics, investment and specialist training—a connected starting point for industrial decisions and B2B collaboration across CGT.",
    primary:"Request an industry collaboration",
    secondary:"Explore the intelligence platform",
    proof:"Six connected pathways from evidence and expertise to industry collaboration",
    items:[
      {id:"cdmo",href:"/manufacturing",title:"GMP, CDMO & manufacturing network",description:"Discover and compare cell and gene therapy manufacturers, stated capacity, process development, QC, cryopreservation and tech-transfer capabilities.",offer:"Organization profiles · Capability listings · Facility comparison",action:"Explore manufacturing & CDMOs"},
      {id:"quality",href:"/regulatory",title:"GMP, QC & CMC readiness",description:"A self-assessment framework for quality systems, processes, validation, documentation, contamination control and technology-transfer readiness, with specialist referral pathways.",offer:"Gap reports · Initial assessments · Specialist projects",action:"Explore GMP & regulatory guidance"},
      {id:"market",href:"/partners",title:"B2B supplier & equipment marketplace",description:"Connect centres with suppliers of raw materials, kits, closed processing systems, QC equipment, cryopreservation and storage—with technical review and RFQ requests.",offer:"Supplier profiles · RFQ requests · Commercial introductions",action:"Submit a collaboration request"},
      {id:"capital",href:"/investments",title:"Investment & partnership intelligence",description:"Monitor companies, pipelines, financing, investors, deals and industrial partnerships—distinguishing verified information from leads requiring review.",offer:"Market reports · Competitor maps · Opportunity analysis",action:"Explore investment radar"},
      {id:"cold",href:"/delivery",title:"Advanced-therapy cold chain & logistics",description:"Map cryogenic transport and storage capabilities, temperature monitoring, Chain of Identity, Chain of Custody and sensitive-product delivery requirements.",offer:"Provider maps · Supply-chain reviews · Pilot requests",action:"Explore delivery technologies"},
      {id:"academy",href:"/academy",title:"Industrial academy & specialist training",description:"Learning pathways in GMP, QC, potency assays, CMC, aseptic processing, cryopreservation and tech transfer for scientific and industry teams.",offer:"Specialist courses · Corporate workshops · Instructor partnerships",action:"Explore PCELL Academy"}
    ] as Item[],
    workflowTitle:"How PCELL industry engagements work",
    workflow:[
      {n:"01",title:"Scope the need",text:"Define the technical need, product type, development stage, geography, capacity and project constraints."},
      {n:"02",title:"Discover & review evidence",text:"Identify options from public sources and submitted information; show provenance, dates and unverified fields separately."},
      {n:"03",title:"Report & connect",text:"Prepare a scoped deliverable and, if requested, open a transparent connection to a provider or specialist."}
    ],
    revenueTitle:"A transparent, staged business model",
    revenue:[
      {name:"Open access",text:"Public discovery and original-source links without paywalling essential public information."},
      {name:"Professional services",text:"Specialist reports, facility comparisons, initial assessments and market analysis with agreed scope and fees."},
      {name:"Enterprise services",text:"Custom dashboards, competitor monitoring, capacity maps and team workflows after demand validation."},
      {name:"Commercial network",text:"Enhanced profiles, RFQs and transparent buyer-supplier introductions with commercial relationships disclosed."}
    ],
    pilotTitle:"90-day launch plan",
    pilot:["Build an initial sourced directory of facilities, CDMOs and suppliers with review dates","Standardize fields for capacity, modality, services, certifications and geography","Launch industry-collaboration and RFQ intake; no automatic purchase or payment","Prepare a sample facility-comparison report and a GMP/CMC readiness report","Interview prospective customers and run a limited pilot to test willingness to pay"],
    trustTitle:"Trust, evidence & operating boundaries",
    trust:["A company listing is not a PCELL endorsement, qualification, audit or certification.","Each field is labelled as sourced, self-reported, unverified or requiring an update.","PCELL does not issue official GMP certificates, regulatory approvals or legal advice.","Public data is not resold as proprietary datasets without redistribution rights.","No patient records, sensitive personal data or clinical case files belong in this marketplace."],
    ctaTitle:"Have an industrial need or partnership proposal?",
    ctaText:"Contact PCELL to list a facility, submit capabilities, request an assessment, raise an RFQ or scope an industry pilot.",
    cta:"Start an industry conversation",
    status:"Launch status: this page is a product roadmap and industry-intake gateway. A transactional marketplace, online payments, GMP certification and paid subscriptions are not represented as active. Each service will launch only after capacity, sources, contracts, security and required permissions are validated."
  }
} as const;

function Illustration({ id }: { id: string }) {
  return <svg className={styles.art} viewBox="0 0 420 220" role="img" aria-label={id + " industry illustration"}>
    <defs>
      <linearGradient id={id+"g"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38c7b7"/><stop offset="1" stopColor="#8b8ee8"/></linearGradient>
      <radialGradient id={id+"glow"}><stop offset="0" stopColor="#45cbbb" stopOpacity=".34"/><stop offset="1" stopColor="#45cbbb" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="210" cy="112" rx="178" ry="104" fill={"url(#"+id+"glow)"} />
    {id.endsWith("cdmo") && <g stroke={"url(#"+id+"g)"} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M80 175V85l52-28 52 28v90M184 175V68l52-28 52 28v107M288 175V96l34-18 34 18v79"/><path d="M101 105h24m-24 25h24m-24 25h24m81-72h26m-26 26h26m-26 26h26m81-18h22m-22 25h22"/><path d="M64 178h296"/><circle cx="236" cy="42" r="8" fill="#7edfd3" stroke="none"/></g>}
    {id==="quality" && <g stroke={"url(#"+id+"g)"} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M210 28 300 62v57c0 39-37 66-90 82-53-16-90-43-90-82V62z"/><path d="m164 111 31 31 65-69"/><path d="M152 65h116" strokeOpacity=".35"/></g>}
    {id==="market" && <g stroke={"url(#"+id+"g)"} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="48" y="66" width="100" height="86" rx="14"/><rect x="272" y="66" width="100" height="86" rx="14"/><path d="M148 108h124m-22-20 22 20-22 20"/><circle cx="98" cy="95" r="13"/><path d="M76 130q22-28 44 0M300 92h44m-44 24h44m-44 24h26"/></g>}
    {id==="capital" && <g stroke={"url(#"+id+"g)"} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M70 175h280M92 160v-42h48v42m28 0V94h48v66m28 0V68h48v92m28 0V40h38v120"/><path d="m85 94 70-35 57 12 86-42 42 11"/><circle cx="85" cy="94" r="6" fill="#43c5b8"/><circle cx="212" cy="71" r="6" fill="#43c5b8"/><circle cx="298" cy="29" r="6" fill="#43c5b8"/></g>}
    {id==="cold" && <g stroke={"url(#"+id+"g)"} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="92" y="63" width="236" height="112" rx="22"/><path d="M92 103h236M145 63v112m130-112v112"/><path d="M210 82v54m-22-42 44 30m0-30-44 30m22-54-9 13m9-13 9 13m-22 29 13-3m9 3-13-3"/><path d="M62 181h296"/></g>}
    {id==="academy" && <g stroke={"url(#"+id+"g)"} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M210 68c-45-31-87-30-128-12v112c41-18 83-19 128 12 45-31 87-30 128-12V56c-41-18-83-19-128 12z"/><path d="M210 68v112M112 85q39-12 72 5m-72 23q39-12 72 5m124-33q-39-12-72 5m72 23q-39-12-72 5"/><path d="M210 36v20m-12-10h24"/></g>}
  </svg>;
}

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return {
    title: fa ? "صنعت و کسب‌وکار PCELL | سلول‌درمانی و ژن‌درمانی" : "PCELL Industry & Business | Cell & Gene Therapy",
    description: fa ? "شبکه مراکز GMP و CDMO، ارزیابی آمادگی صنعتی، بازار B2B، سرمایه‌گذاری، زنجیره سرد و آکادمی تخصصی CGT." : "GMP and CDMO discovery, industrial readiness, B2B suppliers, investment intelligence, cold-chain logistics and specialist CGT training.",
    alternates: { canonical: `/${lang}/industry`, languages: { fa: "/fa/industry", en: "/en/industry" } }
  };
}


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return localizedPageMetadata({ lang, path: "/industry", titleFa: "هوشمندی صنعت سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Industry Intelligence | PCELL", descriptionFa: "اکوسیستم صنعتی CGT شامل مراکز GMP و CDMO، تأمین‌کنندگان، زنجیره سرد، سرمایه‌گذاری و مسیرهای همکاری سازمانی را کاوش کنید.", descriptionEn: "Explore the CGT industry ecosystem: GMP and CDMO facilities, suppliers, cold-chain logistics, investment signals and organizational collaboration pathways." });
}

export default async function IndustryPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const c = copy[lang as Lang];
  return <main className={styles.page} dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className={styles.hero}>
      <Link href={`/${lang}`} className={styles.back}>← {fa ? "داشبورد اصلی" : "Main dashboard"}</Link>
      <div className={styles.heroGrid}>
        <div><p className={styles.eyebrow}>{c.eyebrow}</p><h1>{c.title}</h1><p className={styles.intro}>{c.intro}</p><div className={styles.actions}><Link className={styles.primary} href={`/${lang}/partners`}>{c.primary}</Link><Link className={styles.secondary} href={`/${lang}/platform`}>{c.secondary}</Link></div></div>
        <div className={styles.heroArt} aria-hidden="true"><Illustration id="hero-cdmo"/><span>GMP · CDMO · CMC · QC</span></div>
      </div>
    </header>
    <section className={styles.section}><div className={styles.sectionHead}><p className={styles.eyebrow}>INDUSTRY OPPORTUNITIES</p><h2>{c.proof}</h2></div>
      <div className={styles.cards}>{c.items.map((item) => <article className={styles.card} key={item.id}><div className={styles.visual}><Illustration id={item.id}/></div><div className={styles.cardBody}><span className={styles.cardIndex}>{item.id.toUpperCase()}</span><h3>{item.title}</h3><p>{item.description}</p><div className={styles.offer}>{item.offer}</div><Link href={`/${lang}${item.href}`} className={styles.cardLink}>{item.action} ↗</Link></div></article>)}</div>
    </section>
    <section className={styles.workflow}><div className={styles.sectionHead}><p className={styles.eyebrow}>INDUSTRY WORKFLOW</p><h2>{c.workflowTitle}</h2></div><div className={styles.steps}>{c.workflow.map((x) => <article key={x.n}><span>{x.n}</span><h3>{x.title}</h3><p>{x.text}</p></article>)}</div></section>
    <section className={styles.section}><div className={styles.sectionHead}><p className={styles.eyebrow}>BUSINESS MODEL</p><h2>{c.revenueTitle}</h2></div><div className={styles.revenue}>{c.revenue.map((x) => <article key={x.name}><h3>{x.name}</h3><p>{x.text}</p></article>)}</div></section>
    <section className={styles.pilot}><div><p className={styles.eyebrow}>FIRST 90 DAYS</p><h2>{c.pilotTitle}</h2></div><ol>{c.pilot.map((x) => <li key={x}>{x}</li>)}</ol></section>
    <section className={styles.trust}><h2>{c.trustTitle}</h2><ul>{c.trust.map((x) => <li key={x}>{x}</li>)}</ul></section>
    <section className={styles.cta}><p className={styles.eyebrow}>BUILD WITH PCELL</p><h2>{c.ctaTitle}</h2><p>{c.ctaText}</p><Link className={styles.primary} href={`/${lang}/partners`}>{c.cta} ↗</Link></section>
    <p className={styles.status}>{c.status}</p>
  </main>;
}
