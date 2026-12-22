import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import NewsletterCampaignStudio from "@/components/NewsletterCampaignStudio";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "PCELL Newsletter Campaign Studio",
  robots: { index: false, follow: false, nocache: true },
};


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت تحریریه خبرنامه" : "Newsletter Editorial Manager", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function NewsletterCampaignPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}/editorial`}>← {fa ? "بازگشت به تحریریه" : "Back to Editorial Studio"}</Link>
        <p className="eyebrow">PCELL / NEWSLETTER CAMPAIGNS</p>
        <h1>{fa ? "استودیوی کمپین خبرنامه" : "Newsletter Campaign Studio"}</h1>
        <p className="intel-sub">{fa ? "ساخت پیش‌نویس و آماده‌سازی محتوای خبرنامه با کنترل تحریریه." : "Prepare newsletter content and manage editorial approval without sending email."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/editorial/newsletter`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <section className="sponsor-hero">
      <span className="section-overline">{fa ? "ارسال کنترل‌شده" : "HUMAN-CONTROLLED WORKFLOW"}</span>
      <h2>{fa ? "اول کیفیت تحریریه؛ بعداً ارسال" : "Editorial quality first. Sending comes later."}</h2>
      <p>{fa ? "در این مرحله فقط پیش‌نویس ساخته و تأیید می‌شود. ارسال انبوه عمداً فعال نشده تا لغو یک‌کلیکی، مدیریت بازگشت ایمیل‌ها و کنترل ارسال کامل شود." : "This stage only creates and approves drafts. Bulk sending remains deliberately disabled until one-click unsubscribe, bounce handling and dispatch safeguards are complete."}</p>
    </section>
    <NewsletterCampaignStudio lang={fa ? "fa" : "en"} />
  </main>;
}
