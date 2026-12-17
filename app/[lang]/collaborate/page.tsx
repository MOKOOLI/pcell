import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

const themes = {
  fa: [
    ["همکاری پژوهشی و نگارش مقاله", "طراحی مطالعه، مرور نظام‌مند، متاآنالیز، تحلیل داده و نگارش علمی."],
    ["پروژه‌های پیش‌بالینی و ترجمانی", "همکاری در مدل‌های آزمایشگاهی، ارزیابی مکانیسم، زیست‌نشانگرها و انتقال یافته به توسعه."],
    ["توسعه بالینی و مراکز درمانی", "همکاری میان پژوهشگران، مراکز درمانی، حامیان مطالعه و تیم‌های توسعه بالینی."],
    ["تولید، GMP و CMC", "تبادل تجربه درباره فرایندهای سلولی، کنترل کیفیت، مقیاس‌پذیری و توسعه تولید."],
    ["گرنت و کنسرسیوم‌های بین‌المللی", "یافتن همکار برای فراخوان‌های پژوهشی، کنسرسیوم‌ها و پروژه‌های چندمرکزی."],
    ["سخنرانی، ژورنال کلاب و وبینار", "معرفی سخنران، پیشنهاد نشست تخصصی و مشارکت در برنامه‌های علمی PCELL."]
  ],
  en: [
    ["Research & scientific publishing", "Study design, systematic reviews, meta-analysis, data analysis and scientific writing."],
    ["Preclinical & translational projects", "Collaborate on laboratory models, mechanism studies, biomarkers and translational development."],
    ["Clinical development & care centers", "Connect researchers, clinical centers, study sponsors and development teams."],
    ["Manufacturing, GMP & CMC", "Exchange expertise in cell processing, quality control, scale-up and manufacturing development."],
    ["Grants & international consortia", "Find collaborators for research calls, consortia and multicenter projects."],
    ["Speakers, journal clubs & webinars", "Suggest speakers, scientific sessions and contributions to PCELL events."]
  ]
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "مرکز همکاری‌های علمی | PCELL" : "Scientific Collaboration Hub | PCELL";
  const description = fa
    ? "فضای معرفی فرصت‌های همکاری پژوهشی، بالینی، صنعتی، گرنت و رویدادهای علمی در حوزه سلول‌درمانی و ژن‌درمانی."
    : "A contact-led hub for research, clinical, industry, grant and scientific event collaboration in cell and gene therapy.";
  return {
    title, description,
    alternates: { canonical: `/${lang}/collaborate`, languages: { fa: "/fa/collaborate", en: "/en/collaborate" } },
    openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir/${lang}/collaborate` }
  };
}

export default async function Collaborate({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const list = themes[fa ? "fa" : "en"];
  const subject = encodeURIComponent(fa ? "درخواست همکاری علمی با PCELL" : "Scientific collaboration enquiry with PCELL");
  const body = encodeURIComponent(fa
    ? "سلام مدیریت PCELL،\n\nموضوع همکاری:\nنام و وابستگی سازمانی:\nحوزه تخصصی:\nنوع همکاری موردنظر:\nلینک پروفایل یا مقاله مرتبط:\n\nبا احترام"
    : "Hello PCELL team,\n\nCollaboration topic:\nName and affiliation:\nArea of expertise:\nProposed collaboration:\nRelevant profile or publication link:\n\nBest regards");
  const mailto = `mailto:Gcelltherapy@gmail.com?subject=${subject}`;
  const generalMailto = `${mailto}&body=${body}`;
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / SCIENTIFIC COLLABORATION</p>
        <h1>{fa ? "مرکز همکاری‌های علمی" : "Scientific Collaboration Hub"}</h1>
        <p className="intel-sub">{fa
          ? "PCELL می‌خواهد پژوهشگران، پزشکان، مراکز علمی و فعالان صنعت را برای شکل‌دادن همکاری‌های معتبر در سلول‌درمانی و ژن‌درمانی به هم نزدیک کند."
          : "PCELL aims to connect researchers, clinicians, scientific centers and industry teams to explore evidence-led collaboration across cell and gene therapy."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/collaborate`}>{fa ? "English" : "فارسی"}</Link>
    </header>

    <section className="intel-stats">
      <div><span>{fa ? "حوزه‌های همکاری" : "Collaboration themes"}</span><strong>06</strong></div>
      <div><span>{fa ? "کانال دریافت درخواست" : "Enquiry channel"}</span><strong>{fa ? "فرم + ایمیل" : "Form + email"}</strong></div>
      <div><span>{fa ? "مدل معرفی" : "Introduction model"}</span><strong>{fa ? "با هماهنگی" : "Coordinated"}</strong></div>
    </section>

    <div className="trial-intel-grid" style={{ marginTop: 22 }}>
      {list.map(([title, description], index) => <article className="intel-record" key={title}>
        <div className="intel-record-meta"><span>0{index + 1}</span><span>{fa ? "پیشنهاد همکاری" : "Collaboration theme"}</span></div>
        <h2>{title}</h2><p>{description}</p>
        <a href={`${mailto}&body=${encodeURIComponent((fa ? "موضوع انتخابی: " : "Selected theme: ") + title + "\n\n" + decodeURIComponent(body))}`}>{fa ? "طرح این همکاری ↗" : "Propose this collaboration ↗"}</a>
      </article>)}
    </div>

    <section className="intel-record" style={{ marginTop: 24 }}>
      <p className="eyebrow">STRUCTURED PARTNERSHIP EXCHANGE</p>
      <h2>{fa ? "ثبت رسمی پیشنهاد همکاری یا طرح سرمایه‌پذیر" : "Submit a structured partnership or investment proposal"}</h2>
      <p>{fa ? "شرکت‌های دارویی، مراکز تحقیقاتی، دانشگاه‌ها، بیمارستان‌ها، تیم‌های توسعه و سرمایه‌گذاران می‌توانند پیشنهاد خود را با فناوری مرتبط، سازمان، کشور، مرحله پروژه، مبلغ هدف و پیوند منبع رسمی ثبت کنند. اطلاعات تا زمان بررسی تحریریه عمومی نمی‌شود." : "Pharma companies, research centers, universities, hospitals, development teams and investors can submit a proposal with its modality, organization, country, project stage, funding target and official evidence link. Submissions remain private until editorial review."}</p>
      <div className="trial-intel-grid" style={{ marginTop: 16 }}>
        <article className="intel-record"><h3>{fa ? "همکاری صنعتی و سازمانی" : "Industry & institutional partnership"}</h3><p>{fa ? "برای همکاری شرکت، مرکز تحقیقاتی، بیمارستان یا دانشگاه." : "For company, research-center, hospital or university partnerships."}</p><Link href={`/${lang}/opportunities?type=partnership#submit-opportunity`}>{fa ? "ثبت پیشنهاد همکاری" : "Submit partnership"} →</Link></article>
        <article className="intel-record"><h3>{fa ? "همکاری پژوهشی" : "Research collaboration"}</h3><p>{fa ? "برای پروژه مشترک، کنسرسیوم، مقاله یا مطالعه چندمرکزی." : "For joint projects, consortia, publications or multicenter studies."}</p><Link href={`/${lang}/opportunities?type=collaboration#submit-opportunity`}>{fa ? "ثبت همکاری پژوهشی" : "Submit collaboration"} →</Link></article>
        <article className="intel-record"><h3>{fa ? "طرح آماده جذب سرمایه" : "Investment-ready project"}</h3><p>{fa ? "برای طرح‌های سلولی و ژنی با مرحله توسعه و نیاز مالی مشخص." : "For cell and gene therapy projects with a defined development stage and funding target."}</p><Link href={`/${lang}/opportunities?type=investment_project#submit-opportunity`}>{fa ? "ثبت طرح سرمایه‌پذیر" : "Submit investment project"} →</Link></article>
        <article className="intel-record"><h3>{fa ? "گرنت و کنسرسیوم" : "Grants & consortia"}</h3><p>{fa ? "برای فراخوان‌ها و همکاری‌های تأمین مالی پژوهش." : "For research funding calls and funded collaborations."}</p><Link href={`/${lang}/opportunities?type=grant#submit-opportunity`}>{fa ? "ثبت فرصت گرنت" : "Submit grant opportunity"} →</Link></article>
      </div>
      <p style={{ marginTop: 14 }}><Link href={`/${lang}/organizations`}>{fa ? "کشف هویت دانشگاه‌ها و مراکز در اطلس ROR (بدون تأیید خودکار ارتباط CGT)" : "Discover organization identities in the ROR atlas (not automatic CGT qualification)"} →</Link></p>
    </section>

    <section className="intel-record" style={{ marginTop: 24 }}>
      <p className="eyebrow">HOW IT WORKS</p>
      <h2>{fa ? "فرایند فعلی همکاری" : "Current collaboration workflow"}</h2>
      <ol>
        {(fa
          ? ["پیشنهاد ساختاریافته را در تابلوی فرصت‌ها ثبت کنید یا برای موضوعات محرمانه و غیرقابل‌انتشار از ایمیل رسمی استفاده کنید.", "تیم PCELL ارتباط مستقیم با سلول‌درمانی یا ژن‌درمانی، منبع و اطلاعات سازمانی را بررسی می‌کند؛ انتشار فقط پس از تأیید انجام می‌شود.", "معرفی طرفین فقط با رضایت آن‌ها انجام می‌شود؛ سامانه تطبیق خودکار و پیام‌رسان خصوصی هنوز فعال نیست."]
          : ["Submit a structured proposal through the opportunity board, or use the official email channel for confidential or non-public enquiries.", "The PCELL team reviews direct cell/gene therapy relevance, source evidence and organization details; publication occurs only after approval.", "Introductions happen only with participant consent; automated matching and private messaging are not yet available."]
        ).map(item => <li key={item}>{item}</li>)}
      </ol>
      <div className="hero-actions" style={{ marginTop: 18 }}>
        <a className="primary-cta" href={generalMailto}>{fa ? "ارسال پیشنهاد همکاری" : "Send a collaboration proposal"} ↗</a>
        <a className="secondary-cta" href="https://t.me/moh3nko" target="_blank" rel="noopener noreferrer">{fa ? "ارتباط در تلگرام" : "Contact on Telegram"} ↗</a>
      </div>
    </section>

    <section className="intel-record" style={{ marginTop: 18 }}>
      <h2>{fa ? "ارتباط با شبکه پژوهشگران" : "Connect through the scientist network"}</h2>
      <p>{fa ? "برای مشاهده پروفایل‌های تأییدشده یا ثبت درخواست پروفایل علمی به شبکه پژوهشگران بروید." : "Explore verified public profiles or submit a request for your own scientific profile."}</p>
      <p><Link href={`/${lang}/scientists`}>{fa ? "ورود به شبکه پژوهشگران" : "Open scientist network"} →</Link></p>
    </section>
    <p className="intel-disclaimer">{fa
      ? "درخواست‌های ساختاریافته از طریق تابلوی فرصت‌ها ثبت و پس از بررسی منتشر می‌شوند؛ ایمیل برای هماهنگی خصوصی باقی است. سامانه تطبیق خودکار همکار یا پیام‌رسان خصوصی هنوز فعال نیست. لطفاً اطلاعات محرمانه بیماران، داده‌های حساس یا اسناد مالکیتی را از طریق ایمیل عمومی و تلگرام ارسال نکنید."
      : "Structured proposals are submitted through the opportunity board and published only after review; email remains available for private coordination. Automated collaborator matching and private messaging are not yet available. Do not send confidential patient information, sensitive data or proprietary documents through public email or Telegram."}</p>
  </main>;
}
