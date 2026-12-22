import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { langs, Lang } from "@/lib/i18n";
import { getAuth } from "@/lib/auth/server";
import MemberSignOut from "@/components/MemberSignOut";
import LinkScientistProfile from "@/components/LinkScientistProfile";
import "../auth/member-auth.css";
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const fa = lang === "fa";
  const title = fa ? "حساب اعضای PCELL Connect" : "PCELL Connect member account";
  const description = fa ? "فضای خصوصی حساب اعضا برای همکاری علمی در PCELL." : "Private member account area for PCELL scientific collaboration.";
  const canonical = `/${lang}/connect`;
  return {
    title,
    description,
    alternates: { canonical, languages: { fa: `/fa/connect`, en: `/en/connect` } },
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
    openGraph: { type: "website", siteName: "PCELL", title, description, url: `https://gcelltherapy.ir${canonical}`, locale: fa ? "fa_IR" : "en_US" },
    twitter: { card: "summary", title, description },
  };
}

export const dynamic = "force-dynamic";
export default async function MemberConnectPage({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 if (!langs.includes(lang as Lang)) notFound();
 const current = lang as "fa" | "en", auth = getAuth();
 if (!auth) return <main className="member-auth-page" dir={current==="fa"?"rtl":"ltr"} lang={current}><header className="member-auth-header"><Link href={`/${current}`}>← PCELL</Link><Link href={`/${current==="fa"?"en":"fa"}/connect`}>{current==="fa"?"English":"فارسی"}</Link></header><section className="member-auth-card"><h1>{current==="fa"?"ورود اعضا هنوز پیکربندی نشده":"Member sign-in is not configured"}</h1><p>{current==="fa"?"این محیط هنوز به سرویس احراز هویت متصل نشده است.":"This deployment is not connected to the authentication service yet."}</p><Link href={`/${current}/auth`}>{current==="fa"?"ورود / عضویت":"Sign in / Join"} →</Link></section></main>;
 const result = await auth.getSession(), user = result.data?.user;
 if (!user) redirect(`/${current}/auth`);
 return <main className="member-auth-page" dir={current==="fa"?"rtl":"ltr"}>
  <header className="member-auth-header"><Link href={`/${current}`}>← PCELL</Link><Link href={`/${current==="fa"?"en":"fa"}/connect`}>{current==="fa"?"English":"فارسی"}</Link></header>
  <section className="member-auth-card">
   <div className="member-auth-brand"><span className="member-auth-mark">P</span><span><b>PCELL CONNECT</b><small>{current==="fa"?"حساب علمی شما":"YOUR SCIENTIFIC ACCOUNT"}</small></span></div>
   <h1>{current==="fa"?"خوش آمدید":"Welcome to PCELL Connect"}</h1>
   <p className="member-auth-intro">{current==="fa"?"حساب شما با موفقیت احراز هویت شده است. امکانات ارتباطی علمی به‌صورت مرحله‌ای فعال می‌شوند.":"Your account is authenticated. Scientific collaboration features will be enabled in staged releases."}</p>
   <p>{user.name || "PCELL member"}</p><p>{user.email}</p>
   <div className="member-connect-actions"><Link href={`/${current}/connect/profile`}>{current==="fa"?"مدیریت پروفایل علمی":"Manage scientist profile"} →</Link><Link href={`/${current}/connect/notifications`}>{current==="fa"?"مرکز اعلان‌ها":"Notification center"} →</Link><Link href={`/${current}/connect/messages`}>{current==="fa"?"صندوق پیام‌های خصوصی":"Private message inbox"} →</Link><Link href={`/${current}/connect/collaborations`}>{current==="fa"?"مدیریت همکاری‌های پژوهشی":"Manage collaborations"} →</Link><Link href={`/${current}/collaborations`}>{current==="fa"?"فرصت‌های همکاری":"Collaboration opportunities"} →</Link><Link href={`/${current}/scientists`}>{current==="fa"?"شبکه پژوهشگران":"Scientist network"} →</Link></div>
   <LinkScientistProfile fa={current==="fa"}/><MemberSignOut lang={current}/>
  </section>
 </main>;
}
