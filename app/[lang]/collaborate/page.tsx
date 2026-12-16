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
      <div><span>{fa ? "کانال دریافت درخواست" : "Enquiry channel"}</span><strong>Email</strong></div>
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
      <p className="eyebrow">HOW IT WORKS</p>
      <h2>{fa ? "فرایند فعلی همکاری" : "Current collaboration workflow"}</h2>
      <ol>
        {(fa
          ? ["موضوع و هدف همکاری را از طریق ایمیل رسمی ارسال کنید.", "مدیریت PCELL درخواست را بررسی و در صورت تناسب برای هماهنگی اولیه پاسخ می‌دهد.", "معرفی طرفین فقط با رضایت آن‌ها انجام می‌شود؛ هیچ پروفایل یا اطلاعات خصوصی بدون اجازه منتشر نمی‌شود."]
          : ["Send the topic and intended outcome through the official email channel.", "PCELL administration reviews the enquiry and responds to suitable proposals for initial coordination.", "Introductions happen only with participant consent; private profile details are never published without permission."]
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
      ? "این نسخه، درخواست‌ها را از طریق ایمیل مدیریت دریافت می‌کند و سامانه خودکار تطبیق همکار یا پیام‌رسان خصوصی نیست. لطفاً اطلاعات محرمانه بیماران، داده‌های حساس یا اسناد مالکیتی را از طریق ایمیل عمومی و تلگرام ارسال نکنید."
      : "This initial version receives proposals through the administrator email; it is not an automated collaborator-matching or private-messaging system. Do not send confidential patient information, sensitive data or proprietary documents through public email or Telegram."}</p>
  </main>;
}
