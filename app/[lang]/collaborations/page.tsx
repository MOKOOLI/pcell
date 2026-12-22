import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import {notFound} from "next/navigation";
import {langs,Lang} from "@/lib/i18n";
import CollaborationBoard from "@/components/CollaborationBoard";
import "@/app/events.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
 const { lang } = await params;
 return localizedPageMetadata({ lang, path: "/collaborations", titleFa: "فرصت‌های همکاری پژوهشی سلول‌درمانی و ژن‌درمانی | PCELL", titleEn: "Cell & Gene Therapy Research Collaborations | PCELL", descriptionFa: "فرصت‌های همکاری علمی، پژوهشی و بین‌رشته‌ای در حوزه سلول‌درمانی و ژن‌درمانی را بررسی کنید.", descriptionEn: "Explore scientific, research and interdisciplinary collaboration opportunities in cell and gene therapy." });
}

export default async function CollaborationsPage({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / SCIENTIFIC NETWORK</p><h1>{fa?"همکاری‌های پژوهشی":"Research Collaborations"}</h1><p className="intel-sub">{fa?"فرصت‌های همکاری علمی در حوزه سلول‌درمانی و ژن‌درمانی":"Scientific collaboration opportunities in cell and gene therapy."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/collaborations`}>{fa?"English":"فارسی"}</Link></header>
  <CollaborationBoard fa={fa}/>
  <p className="intel-disclaimer">{fa?"فرصت‌ها پس از بررسی تحریریه منتشر می‌شوند. اطلاعات درخواست‌های همکاری فقط در اختیار صاحب فرصت و متقاضی قرار می‌گیرد.":"Opportunities are published after editorial review. Collaboration applications are visible only to the applicant and opportunity owner."}</p>
 </main>;
}
