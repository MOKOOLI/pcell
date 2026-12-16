import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";

export function generateStaticParams() { return langs.map((lang) => ({ lang })); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "ارتباط با مدیریت PCELL" : "Contact PCELL Administration";
  const description = fa
    ? "راه‌های رسمی ارتباط با مدیریت PCELL برای پرسش‌ها، پیشنهادها، همکاری علمی، رویدادها و حمایت مالی."
    : "Official PCELL administration contact channels for questions, feedback, scientific collaborations, events and partnerships.";
  return {
    title, description,
    alternates: { canonical: `/${lang}/contact`, languages: { fa: "/fa/contact", en: "/en/contact" } },
    openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir/${lang}/contact` }
  };
}

export default async function Contact({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const topics = fa
    ? ["پیشنهاد اصلاح یا افزودن داده", "همکاری پژوهشی و علمی", "ثبت وبینار، کنگره یا نشست", "اسپانسری و مشارکت صنعتی", "گزارش خطا یا مشکل فنی", "سایر پرسش‌ها"]
    : ["Data correction or addition", "Scientific and research collaboration", "Webinar, congress or session submission", "Sponsorship and industry partnerships", "Bug report or technical issue", "Other questions"];
  return <main className="intel-wrap" dir={fa ? "rtl" : "ltr"} lang={lang}>
    <header className="intel-header">
      <div>
        <Link className="back-link" href={`/${lang}`}>← {fa ? "داشبورد" : "Dashboard"}</Link>
        <p className="eyebrow">PCELL / ADMINISTRATION</p>
        <h1>{fa ? "ارتباط با مدیریت PCELL" : "Contact PCELL Administration"}</h1>
        <p className="intel-sub">{fa
          ? "برای پرسش‌ها، پیشنهادها، اصلاح اطلاعات، همکاری علمی و ارتباطات صنعتی از راه‌های رسمی زیر استفاده کنید."
          : "Use the official channels below for questions, feedback, data corrections, scientific collaboration and industry enquiries."}</p>
      </div>
      <Link className="intel-lang" href={`/${fa ? "en" : "fa"}/contact`}>{fa ? "English" : "فارسی"}</Link>
    </header>
    <div className="trial-intel-grid">
      <article className="intel-record">
        <p className="eyebrow">OFFICIAL EMAIL</p>
        <h2>{fa ? "ایمیل مدیریت" : "Administrator email"}</h2>
        <p className="intel-sub">Gcelltherapy@gmail.com</p>
        <a className="primary-cta" href="mailto:Gcelltherapy@gmail.com?subject=PCELL%20Enquiry">{fa ? "ارسال ایمیل" : "Send an email"} ↗</a>
      </article>
      <article className="intel-record">
        <p className="eyebrow">TELEGRAM</p>
        <h2>{fa ? "ارتباط تلگرامی" : "Telegram contact"}</h2>
        <p className="intel-sub">@moh3nko</p>
        <a className="primary-cta" href="https://t.me/moh3nko" target="_blank" rel="noopener noreferrer">{fa ? "بازکردن تلگرام" : "Open Telegram"} ↗</a>
      </article>
    </div>
    <section className="intel-record" style={{ marginTop: 24 }}>
      <h2>{fa ? "برای چه موضوعاتی می‌توانید پیام بدهید؟" : "What can you contact us about?"}</h2>
      <ul>{topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
      <p className="intel-disclaimer">{fa
        ? "لطفاً در پیام خود موضوع، نام سازمان (در صورت ارتباط) و لینک رکورد یا صفحه موردنظر را ذکر کنید. اطلاعات محرمانه بیماران یا داده‌های شخصی حساس را از طریق ایمیل یا تلگرام ارسال نکنید."
        : "Please include the topic, organization (if relevant), and a link to the relevant record or page. Do not send confidential patient information or sensitive personal data through email or Telegram."}</p>
    </section>
    <p className="intel-disclaimer">{fa
      ? "این‌ها کانال‌های رسمی اعلام‌شده فعلی PCELL هستند. فرم تماس امن، تیکتینگ و حساب کاربری پشتیبانی در مراحل بعدی قابل توسعه‌اند."
      : "These are PCELL's currently published official contact channels. Secure contact forms, ticketing and support accounts may be added in a later phase."}</p>
  </main>;
}
