import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { NewsletterUnsubscribe } from "@/components/NewsletterSignup";

export const metadata = { robots: { index: false, follow: false, nocache: true } };


export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "لغو عضویت خبرنامه" : "Newsletter Unsubscribe", description: fa ? "این صفحه بخشی از فضای خصوصی اعضای PCELL است." : "This page is part of the private PCELL member workspace.", robots: { index: false, follow: false } };
}

export default async function UnsubscribePage({ params, searchParams }: {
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
      <p className="eyebrow">PCELL / SUBSCRIPTION PREFERENCES</p>
      <h1>{fa ? "مدیریت عضویت خبرنامه" : "Manage your newsletter subscription"}</h1>
    </div><Link className="intel-lang" href={`/${fa?"en":"fa"}/newsletter/unsubscribe?token=${encodeURIComponent(safeToken)}`}>{fa?"English":"فارسی"}</Link></header>
    <section className="newsletter-panel"><div><h2>{fa ? "لغو دریافت خبرنامه" : "Unsubscribe from PCELL"}</h2>
      <p>{fa ? "این اقدام پس از تأیید شما انجام می‌شود." : "Your subscription will be stopped after you confirm below."}</p></div>
      <NewsletterUnsubscribe lang={lang as Lang} token={safeToken} />
    </section>
  </main>;
}
