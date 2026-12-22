import Link from "next/link";
import { notFound } from "next/navigation";
import { langs,Lang } from "@/lib/i18n";
import OpportunityReviewConsole from "@/components/OpportunityReviewConsole";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang))return{};
 return {title:lang==="fa"?"صف بررسی فرصت‌های PCELL":"PCELL Opportunity Editorial Review",robots:{index:false,follow:false}};
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 const fa = lang === "fa";
 return { title: fa ? "مدیریت تحریریه فرصت‌ها" : "Opportunities Editorial Manager", description: fa ? "این مسیر بخشی از محیط داخلی مدیریت و بازبینی PCELL است." : "This route is part of the internal PCELL editorial and moderation workspace.", robots: { index: false, follow: false } };
}

export default async function EditorialOpportunities({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang))notFound();
 return <div dir={lang==="fa"?"rtl":"ltr"} lang={lang}><div className="intel-wrap" style={{paddingBottom:0}}><header className="intel-header"><div><p className="eyebrow">PCELL / OPPORTUNITY REVIEW</p><p className="intel-sub">{lang==="fa"?"صف بررسی و انتشار فرصت‌ها":"Opportunity moderation queue"}</p></div><Link className="intel-lang" href={`/${lang==="fa"?"en":"fa"}/editorial/opportunities`}>{lang==="fa"?"English":"فارسی"}</Link></header></div><OpportunityReviewConsole fa={lang==="fa"}/></div>;
}
