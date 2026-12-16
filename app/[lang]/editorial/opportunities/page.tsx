import { notFound } from "next/navigation";
import { langs,Lang } from "@/lib/i18n";
import OpportunityReviewConsole from "@/components/OpportunityReviewConsole";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang))return{};
 return {title:lang==="fa"?"صف بررسی فرصت‌های PCELL":"PCELL Opportunity Editorial Review",robots:{index:false,follow:false}};
}
export default async function EditorialOpportunities({params}:{params:Promise<{lang:string}>}) {
 const {lang}=await params;
 if(!langs.includes(lang as Lang))notFound();
 return <OpportunityReviewConsole fa={lang==="fa"}/>;
}
