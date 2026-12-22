import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {langs,Lang} from "@/lib/i18n";
import {getMemberSession} from "@/lib/auth/server";
import CollaborationManager from "@/components/CollaborationManager";
import "../../auth/member-auth.css";
export const dynamic="force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت همکاری‌های پژوهشی" : "Member Collaboration Workspace", description: fa ? "این صفحه بخشی از فضای خصوصی اعضای PCELL است." : "This page is part of the private PCELL member workspace.", robots: { index: false, follow: false } };
}

export default async function MyCollaborations({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const current=lang as "fa"|"en",fa=current==="fa";
 const session=await getMemberSession();const user=session?.user as ({id?:string;emailVerified?:boolean}|undefined);
 if(!user?.id||user.emailVerified!==true)redirect(`/${current}/auth`);
 return <main className="member-auth-page" dir={fa?"rtl":"ltr"} lang={current}><header className="member-auth-header"><Link href={`/${current}/connect`}>← PCELL Connect</Link><Link href={`/${current}/collaborations`}>{fa?"فرصت‌های همکاری":"Collaboration board"} →</Link></header><section className="member-auth-card"><div className="member-auth-brand"><span className="member-auth-mark">P</span><span><b>PCELL CONNECT</b><small>{fa?"مدیریت همکاری‌های پژوهشی":"RESEARCH COLLABORATION"}</small></span></div><CollaborationManager fa={fa}/></section></main>;
}
