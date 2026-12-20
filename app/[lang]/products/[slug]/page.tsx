import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getRegulatoryProducts, getProductEvidence, productSlug } from "@/lib/intelligence";

export const revalidate=600;

const loadProducts = cache(async () => getRegulatoryProducts());
export async function generateMetadata({params}:{params:Promise<{lang:string;slug:string}>}) {
 const {lang,slug}=await params;
 if(!langs.includes(lang as Lang)) return {};
 const product=(await loadProducts()).find(p=>productSlug(p.title_en)===encodeURIComponent(slug));
 if(!product) return {};
 const title=lang==="fa"?`${product.title_en} | رکورد محصول در PCELL`:`${product.title_en} | Cell & Gene Therapy Product`;
 const description=lang==="fa"
  ? `اطلاعات فهرست نظارتی FDA CBER برای ${product.title_en}، سازنده درج‌شده و شواهد مرتبط در PCELL.`
  : `FDA CBER listing, named manufacturer and related public-source evidence for ${product.title_en} in PCELL.`;
 return {
  title, description,
  alternates:{canonical:`/${lang}/products/${encodeURIComponent(slug)}`,languages:{fa:`/fa/products/${encodeURIComponent(slug)}`,en:`/en/products/${encodeURIComponent(slug)}`}},
  openGraph:{type:"website",siteName:"PCELL",title,description,url:`https://gcelltherapy.ir/${lang}/products/${encodeURIComponent(slug)}`,locale:lang==="fa"?"fa_IR":"en_US"},
 };
}

export default async function ProductDetail({params}:{params:Promise<{lang:string;slug:string}>}){
 const {lang,slug}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const products=await loadProducts();const product=products.find(p=>productSlug(p.title_en)===encodeURIComponent(slug));if(!product)notFound();
 const evidence=await getProductEvidence(product.title_en,product.company);
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}/products`}>← {fa?"همه محصولات":"All products"}</Link><p className="eyebrow">{product.source_name||"REGULATORY SOURCE"} / PRODUCT RECORD</p><h1>{product.title_en}</h1><p className="intel-sub">{fa?"رکورد محصول در مجموعه‌داده رسمی منبع نظارتی":"Product record indexed from an official regulatory dataset."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/products/${encodeURIComponent(slug)}`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"سازنده درج‌شده":"Listed manufacturer"}</span><strong style={{fontSize:"1.15rem"}}>{product.company||"Not specified"}</strong></div><div><span>{fa?"اشاره صریح به نام محصول":"Exact product-name matches"}</span><strong>{evidence.filter(s=>s.link_confidence==="exact-product-name-text-match").length}</strong></div><div><span>{fa?"رکوردهای صرفاً مرتبط با سازنده":"Manufacturer-only records"}</span><strong>{evidence.filter(s=>s.link_confidence==="manufacturer-name-only").length}</strong></div><div><span>{fa?"منبع مجوز":"Regulatory source"}</span><strong>{product.source_name||"—"}</strong></div></section>
  <article className="intel-record"><div className="intel-record-meta"><span>OFFICIAL REGULATORY SOURCE</span></div><h3><a href={product.original_url} target="_blank" rel="noopener noreferrer">{fa?"مشاهده رکورد منبع رسمی":"Open official source record"} ↗</a></h3><p>{product.summary_en}</p></article>
  <div className="intel-section-head"><div><p className="eyebrow">RELATED EVIDENCE</p><h2>{fa?"شواهد محصول و سازنده":"Product-specific & manufacturer evidence"}</h2></div><span>{evidence.length}</span></div>
  {evidence.length===0?<div className="intel-empty">{fa?"هنوز رکوردی با نام صریح محصول یا نام سازنده پیوند نخورده است.":"No exact product-name mentions or manufacturer-linked records have been indexed yet."}</div>:evidence.map(s=><article className="intel-record" key={s.id}>
    <div className="intel-record-meta"><span>{s.source_type||"SOURCE SIGNAL"}{s.trial_phase?` · ${s.trial_phase}`:""}</span>{s.source_name&&<span>{s.source_name}</span>}</div>
    <h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3><p>{s.summary_en?.slice(0,400)}</p>
    <p className="intel-disclaimer">{s.link_confidence==="exact-product-name-text-match"?(fa?`نام محصول در فیلد «${s.evidence_field}» به‌صورت مستقل و کامل دیده شده است؛ این تطبیق متنی است و به‌تنهایی رابطه مالکیت، اثربخشی یا ارتباط بالینی را ثابت نمی‌کند.`:`The product name appears as a complete text token in “${s.evidence_field}”. This is a text match, not proof of ownership, efficacy or a clinical relationship.`):(fa?"این رکورد فقط از طریق نام سازنده مرتبط شده و لزوماً به همین محصول مربوط نیست.":"Manufacturer-name association only; this record is not necessarily about this specific product.")}</p>
  </article>)}
  <p className="intel-disclaimer">{fa?"هیچ ارتباط محصول-کارآزمایی بدون شناسه محصول یا شواهد مستقل ادعا نشده است.":"No product-to-trial relationship is asserted without a product identifier or independent supporting evidence."}</p>
 </main>;
}
