import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getRegulatoryProducts, getProductEvidence, productSlug } from "@/lib/intelligence";

export const revalidate=600;
export async function generateMetadata({params}:{params:Promise<{lang:string;slug:string}>}) {
 const {lang,slug}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const product=(await getRegulatoryProducts()).find(p=>productSlug(p.title_en)===slug);
 if(!product) return {};
 const title=lang==="fa"?`${product.title_en} | رکورد محصول در PCELL`:`${product.title_en} | Cell & Gene Therapy Product`;
 const description=lang==="fa"
  ? `اطلاعات فهرست نظارتی FDA CBER برای ${product.title_en}، سازنده درج‌شده و شواهد مرتبط در PCELL.`
  : `FDA CBER listing, named manufacturer and related public-source evidence for ${product.title_en} in PCELL.`;
 return {
  title, description,
  alternates:{canonical:`/${lang}/products/${slug}`,languages:{fa:`/fa/products/${slug}`,en:`/en/products/${slug}`}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir/${lang}/products/${slug}`,locale:lang==="fa"?"fa_IR":"en_US"},
 };
}

export default async function ProductDetail({params}:{params:Promise<{lang:string;slug:string}>}){
 const {lang,slug}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const products=await getRegulatoryProducts();const product=products.find(p=>productSlug(p.title_en)===slug);if(!product)notFound();
 const evidence=await getProductEvidence(product.title_en,product.company);
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/products`}>← {fa?"همه محصولات":"All products"}</Link><p className="eyebrow">FDA CBER / PRODUCT RECORD</p><h1>{product.title_en}</h1><p className="intel-sub">{fa?"رکورد محصول در فهرست رسمی FDA":"Product record indexed from the official FDA listing."}</p></div></header>
  <section className="intel-stats"><div><span>{fa?"سازنده درج‌شده":"Listed manufacturer"}</span><strong style={{fontSize:"1.15rem"}}>{product.company||"Not specified"}</strong></div><div><span>{fa?"رکوردهای مرتبط با سازنده":"Manufacturer-linked records"}</span><strong>{evidence.length}</strong></div><div><span>{fa?"منبع":"Source"}</span><strong>FDA CBER</strong></div></section>
  <article className="intel-record"><div className="intel-record-meta"><span>OFFICIAL REGULATORY SOURCE</span></div><h3><a href={product.original_url} target="_blank" rel="noopener noreferrer">{fa?"مشاهده رکورد منبع FDA":"Open FDA source record"} ↗</a></h3><p>{product.summary_en}</p></article>
  <div className="intel-section-head"><div><p className="eyebrow">RELATED EVIDENCE</p><h2>{fa?"شواهد مرتبط با سازنده":"Other records associated with manufacturer"}</h2></div><span>{evidence.length}</span></div>
  {evidence.length===0?<div className="intel-empty">{fa?"رکورد دیگری با نام همین سازنده یافت نشد.":"No additional records indexed for this manufacturer."}</div>:evidence.map(s=><article className="intel-record" key={s.id}><div className="intel-record-meta"><span>{s.trial_phase||"SOURCE SIGNAL"}</span></div><h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3><p>{s.summary_en?.slice(0,400)}</p><p className="intel-disclaimer">{fa?"ارتباط سازنده‌ای؛ نه لزوماً ارتباط قطعی با همین محصول.":"Manufacturer-level association only; not necessarily evidence about this specific product."}</p></article>)}
  <p className="intel-disclaimer">{fa?"هیچ ارتباط محصول-کارآزمایی بدون شناسه محصول یا شواهد مستقل ادعا نشده است.":"No product-to-trial relationship is asserted without a product identifier or independent supporting evidence."}</p>
 </main>;
}
