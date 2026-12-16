import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { NewsletterSignup } from "@/components/NewsletterSignup";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const fa=lang==="fa";
 const title=fa?"خبرنامه هوشمندی سلول‌درمانی و ژن‌درمانی | PCELL":"PCELL Cell & Gene Therapy Intelligence Newsletter | PCELL";
 const description=fa?"برای دریافت گزیده‌ای تخصصی از پژوهش‌ها، کارآزمایی‌ها، شرکت‌ها و تحولات نظارتی سلول‌درمانی و ژن‌درمانی عضو شوید.":"Subscribe to a focused briefing on cell and gene therapy research, clinical trials, companies and regulatory developments.";
 const canonical=`/${lang}/newsletter`;
 return {
  title,description,
  alternates:{canonical,languages:{fa:"/fa/newsletter",en:"/en/newsletter"}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir${canonical}`,locale:fa?"fa_IR":"en_US"},
 };
}

export default async function NewsletterPage({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ confirmation?: string }>;
}) {
  const { lang } = await params;
  const { confirmation } = await searchParams;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const confirmationText = confirmation === "success"
    ? (fa ? "ایمیل شما تأیید شد؛ عضویت خبرنامه فعال است." : "Your email is confirmed. Your subscription is active.")
    : confirmation === "invalid"
      ? (fa ? "لینک تأیید نامعتبر یا منقضی شده است." : "The confirmation link is invalid or expired.")
      : confirmation === "error"
        ? (fa ? "فعلاً امکان تأیید وجود ندارد؛ بعداً دوباره تلاش کنید." : "Confirmation is temporarily unavailable. Please try again.")
        : "";
  return <main className="intel-wrap newsletter-page" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div>
      <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
      <p className="eyebrow">PCELL / GLOBAL BRIEFING</p>
      <h1>{fa ? "خبرنامه هوشمندی سلول‌درمانی" : "Cell Therapy Intelligence Briefing"}</h1>
      <p className="intel-sub">{fa ? "تحولات پژوهش، کارآزمایی‌های بالینی، شرکت‌ها و مقررات را در یک خبرنامه تخصصی دنبال کنید." : "A focused briefing on research, clinical trials, company moves and regulatory developments across cell therapy."}</p>
    </div><Link className="intel-lang" href={`/${fa ? "en" : "fa"}/newsletter`}>{fa ? "English" : "فارسی"}</Link></header>
    <section className="newsletter-hero">
      <span className="section-overline">RESEARCH · CLINICAL · INDUSTRY</span>
      <h2>{fa ? "از خبرهای پراکنده تا بینش منسجم" : "Less noise. More cell therapy intelligence."}</h2>
      <p>{fa ? "خلاصه‌های منبع‌دار و گزیده از اکوسیستم جهانی سلول‌درمانی؛ با تفکیک روشن خبر، پژوهش، ثبت مطالعه و اطلاعیه شرکت‌ها." : "Source-linked updates from the global cell therapy ecosystem, with clear distinctions between research, trial registry records and company announcements."}</p>
    </section>
    {confirmationText && <p className="newsletter-confirmation" role="status">{confirmationText}</p>}
    <section className="newsletter-panel">
      <div><span className="section-overline">{fa ? "عضویت رایگان" : "FREE OPT-IN"}</span>
        <h2>{fa ? "به جمع خوانندگان PCELL بپیوندید" : "Join the PCELL reader community"}</h2>
        <p>{fa ? "ثبت‌نام با تأیید دو مرحله‌ای انجام می‌شود. هیچ ایمیلی پیش از تأیید شما ارسال نخواهد شد." : "Double opt-in is required. No newsletter is sent before you confirm your email address."}</p>
      </div>
      <NewsletterSignup lang={lang as Lang} />
    </section>
    <section className="newsletter-standards"><h2>{fa ? "تعهد ما به حریم خصوصی و استقلال علمی" : "Privacy and editorial standards"}</h2>
      <ul>{(fa ? [
        "ایمیل و اطلاعات مشترکان در اختیار اسپانسرها قرار نمی‌گیرد.",
        "محتوای حمایت‌شده با برچسب روشن از محتوای تحریریه‌ای جدا می‌شود.",
        "عضویت فقط پس از تأیید ایمیل فعال می‌شود و لغو آن ساده است.",
        "خبرنامه پس از آماده‌سازی تحریریه و با ارسال انسانی منتشر خواهد شد."
      ] : [
        "Subscriber email addresses are never shared with sponsors.",
        "Sponsored material is clearly separated from independent editorial coverage.",
        "Subscriptions activate only after email confirmation; unsubscribing is straightforward.",
        "Briefings are editorially prepared and sent through a human-controlled workflow."
      ]).map((item) => <li key={item}>{item}</li>)}</ul>
    </section>
  </main>;
}
