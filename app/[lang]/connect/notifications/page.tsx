import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {langs,Lang} from "@/lib/i18n";
import {getMemberSession} from "@/lib/auth/server";
import NotificationInbox from "@/components/NotificationInbox";
import "../../auth/member-auth.css";
export const dynamic="force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مرکز اعلان‌های اعضا" : "Member Notification Center", description: fa ? "این صفحه بخشی از فضای خصوصی اعضای PCELL است." : "This page is part of the private PCELL member workspace.", robots: { index: false, follow: false } };
}

export default async function NotificationsPage({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;
 if(!langs.includes(lang as Lang))notFound();
 const current=lang as "fa"|"en",fa=current==="fa";
 const session=await getMemberSession();
 const user=session?.user as ({id?:string;emailVerified?:boolean}|undefined);
 if(!user?.id||user.emailVerified!==true)redirect(`/${current}/auth`);
 return <main className="member-auth-page" dir={fa?"rtl":"ltr"} lang={current}>
  <header className="member-auth-header"><Link href={`/${current}/connect`}>← PCELL Connect</Link><Link href={`/${current}/connect/messages`}>{fa?"پیام‌های خصوصی":"Private messages"} →</Link></header>
  <section className="member-auth-card"><NotificationInbox fa={fa}/></section>
 </main>;
}
