import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { NewsletterConfirm } from "@/components/NewsletterSignup";

export const metadata = { robots: { index: false, follow: false, nocache: true } };


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "تأیید عضویت خبرنامه" : "Newsletter Subscription Confirmation", description: fa ? "این صفحه بخشی از فضای خصوصی اعضای PCELL است." : "This page is part of the private PCELL member workspace.", robots: { index: false, follow: false } };
}

export default async function ConfirmPage({ params, searchParams }: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { lang } = await params;
  const { token } = await searchParams;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const safeToken = typeof token === "string" && /^[A-Za-z0-9_-]{40,60}$/.test(token) ? token : "";
  return <main className="intel-wrap newsletter-page" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
      <p className="eyebrow">PCELL / EMAIL CONFIRMATION</p>
      <h1>{fa ? "تأیید عضویت خبرنامه" : "Confirm your newsletter subscription"}</h1>
    </div><Link className="intel-lang" href={`/${fa?"en":"fa"}/newsletter/confirm?token=${encodeURIComponent(safeToken)}`}>{fa?"English":"فارسی"}</Link></header>
    <section className="newsletter-panel"><div><h2>{fa ? "یک مرحله تا فعال‌سازی" : "One step to activate your subscription"}</h2>
      <p>{fa ? "برای جلوگیری از تأیید خودکار توسط پیش‌نمایشگرهای ایمیل، فعال‌سازی فقط با کلیک شما انجام می‌شود." : "To prevent automated email link scanners from subscribing you, activation requires your explicit click below."}</p></div>
      <NewsletterConfirm lang={lang as Lang} token={safeToken} />
    </section>
  </main>;
}
