import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { localizedPageMetadata } from "@/lib/seo";
import PartnerInquiryForm from "@/components/PartnerInquiryForm";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  return localizedPageMetadata({
    lang,
    path: "/partners",
    titleFa: "همکاری مراکز سلول‌درمانی و ژن‌درمانی | PCELL",
    titleEn: "Partner with PCELL | Cell & Gene Therapy Centres",
    descriptionFa: "معرفی ظرفیت مراکز، گروه‌های پژوهشی و شرکت‌های فعال در سلول‌درمانی و ژن‌درمانی و آغاز گفت‌وگوی همکاری علمی و صنعتی.",
    descriptionEn: "Showcase centre capabilities and start a scientific or industry collaboration conversation across cell and gene therapy.",
  });
}

export default async function Partners({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const items = fa
    ? [
        ["معرفی ظرفیت‌های مرکز", "حوزه‌های درمانی، فناوری‌ها، زیرساخت‌ها، آزمایشگاه‌ها و توانمندی‌های تولیدی یا پژوهشی خود را معرفی کنید."],
        ["اتصال پژوهش و بالین", "زمینه‌های پژوهش مشترک، ترجمان نتایج، طراحی مطالعه و نیازهای توسعه بالینی را مشخص کنید."],
        ["تبادل دانش و آموزش", "برای نشست علمی، آموزش تخصصی، تبادل تجربه و مشارکت کارشناسان اعلام آمادگی کنید."],
        ["همکاری صنعتی و فناوری", "فرصت‌های همکاری در تولید، GMP، CMC، کنترل کیفیت، ابزارها و فناوری‌های پشتیبان را مطرح کنید."],
      ]
    : [
        ["Showcase centre capabilities", "Introduce therapeutic areas, platforms, infrastructure, laboratories and research or manufacturing strengths."],
        ["Connect research and clinical practice", "Outline joint research, translational work, study design and clinical-development interests."],
        ["Scientific exchange and training", "Explore expert sessions, specialist education, knowledge exchange and shared learning."],
        ["Industry and technology partnerships", "Discuss manufacturing, GMP, CMC, quality control, enabling tools and technology collaboration."],
      ];
  return (
    <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
      <header className="intel-header">
        <div><Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link><p className="eyebrow">PCELL / PARTNER NETWORK</p><h1>{fa ? "شبکه همکاری مراکز تخصصی" : "Institutional Collaboration Network"}</h1><p className="intel-sub">{fa ? "یک نقطه شروع روشن برای مراکز سلول‌درمانی و ژن‌درمانی، دانشگاه‌ها، گروه‌های پژوهشی و شرکت‌های زیست‌فناوری؛ با تأکید بر شفافیت، شواهد و همکاری متقابل." : "A clear starting point for cell and gene therapy centres, universities, research groups and biotechnology companies—with an emphasis on transparency, evidence and mutual value."}</p></div>
        <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/partners`}>{fa ? "English" : "فارسی"}</Link>
      </header>
      <section className="partner-value-grid">
        {items.map(([title, description], index) => <article className="partner-value-card" key={title}><span>0{index + 1}</span><h2>{title}</h2><p>{description}</p></article>)}
      </section>
      <section className="partner-process">
        <p className="eyebrow">{fa ? "HOW WE WORK" : "HOW WE WORK"}</p>
        <h2>{fa ? "همکاری معتبر، مرحله‌به‌مرحله" : "A credible, step-by-step partnership"}</h2>
        <ol>
          <li>{fa ? "دریافت معرفی اولیه و حوزه علاقه‌مندی" : "Receive an initial introduction and areas of interest"}</li>
          <li>{fa ? "بررسی اطلاعات عمومی، هویت سازمانی و تناسب علمی" : "Review public information, institutional identity and scientific fit"}</li>
          <li>{fa ? "گفت‌وگوی مستقیم درباره اهداف، مسئولیت‌ها و منافع متقابل" : "Discuss goals, responsibilities and mutual value"}</li>
          <li>{fa ? "انتشار هر پروفایل یا توافق همکاری فقط پس از تأیید طرفین" : "Publish any profile or collaboration only after both parties approve"}</li>
        </ol>
        <p className="partner-form-note">{fa ? "ارسال درخواست به معنی تأیید خودکار، عضویت رسمی، تأییدیه علمی یا ایجاد تعهد قراردادی نیست." : "Submitting an enquiry does not imply automatic acceptance, formal membership, scientific endorsement or a contractual commitment."}</p>
      </section>
      <section className="partner-form-section" id="enquiry">
        <div><p className="eyebrow">{fa ? "START A CONVERSATION" : "START A CONVERSATION"}</p><h2>{fa ? "مرکز شما چه ظرفیتی برای همکاری دارد؟" : "What could your centre contribute?"}</h2><p className="intel-sub">{fa ? "فرم زیر یک پیش‌نویس ایمیل برای شما آماده می‌کند تا اطلاعات اولیه را با اختیار خود ارسال کنید." : "The form prepares an email draft so you can review and send your introduction yourself."}</p></div>
        <PartnerInquiryForm fa={fa} />
      </section>
      <p className="intel-disclaimer">{fa ? "PCELL اطلاعات محرمانه، داده بیماران یا اسناد حساس سازمانی را از طریق این فرم درخواست نمی‌کند. لطفاً فقط اطلاعات عمومی و غیرمحرمانه ارسال کنید." : "PCELL does not request confidential information, patient data or sensitive institutional documents through this form. Please share public, non-confidential information only."}</p>
    </main>
  );
}
