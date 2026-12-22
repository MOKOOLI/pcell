import { notFound } from "next/navigation";
import Link from "next/link";
import MemberAuthPanel from "@/components/MemberAuthPanel";
import { langs, Lang } from "@/lib/i18n";
import "./member-auth.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const fa = lang === "fa";
  const title = fa ? "ورود به حساب علمی PCELL" : "PCELL scientific account";
  const description = fa ? "ورود یا ساخت حساب کاربری تأییدشده در شبکه علمی PCELL." : "Sign in or create a verified PCELL member account.";
  const canonical = `/${lang}/auth`;
  return {
    title,
    description,
    alternates: { canonical, languages: { fa: `/fa/auth`, en: `/en/auth` } },
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
    openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir${canonical}`, locale: fa ? "fa_IR" : "en_US" },
    twitter: { card: "summary", title, description },
  };
}

export const dynamic = "force-dynamic";

export default async function MemberAuthPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const current = lang as "fa" | "en";
  return <main className="member-auth-page">
    <header className="member-auth-header"><Link href={`/${current}`}>← PCELL</Link><Link href={`/${current === "fa" ? "en" : "fa"}/auth`}>{current === "fa" ? "English" : "فارسی"}</Link></header>
    <MemberAuthPanel lang={current} />
    <footer className="member-auth-footer">PCELL · Global Cell & Gene Therapy Intelligence</footer>
  </main>;
}
