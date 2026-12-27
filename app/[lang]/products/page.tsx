import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getRegulatoryProductsWithStatus, productSlug } from "@/lib/intelligence";

export const revalidate=600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: "/products",
    titleFa: "فهرست محصولات نظارتی FDA و EMA برای درمان سلولی و ژنی | PCELL",
    titleEn: "FDA & EMA Cell and Gene Therapy Product Registry | PCELL",
    descriptionFa: "محصولات سلولی و ژن‌درمانی شناسایی‌شده در منابع رسمی FDA و EMA، همراه با سازنده، وضعیت نظارتی و پیوند به منبع اصلی.",
    descriptionEn: "Browse cell and gene therapy products identified in official FDA and EMA datasets, with manufacturers, regulatory context and source links.",
  });
}
export default async function Products({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const {products,available}=await getRegulatoryProductsWithStatus();
 const manufacturers=new Set(products.map(p=>p.company).filter(Boolean));
 const sources=new Set(products.map(p=>p.source_name).filter(Boolean));
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / PRODUCT REGISTRY</p><h1>{fa?"ثبت محصولات سلولی و ژن‌درمانی":"Cell & Gene Therapy Product Registry"}</h1><p className="intel-sub">{fa?"محصولات شناسایی‌شده در منابع رسمی نظارتی FDA و EMA، همراه با سازنده و پیوند به منبع":"Products identified in official FDA and EMA regulatory datasets, with manufacturer and source links."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/products`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"محصولات ثبت‌شده":"Listed products"}</span><strong>{available?products.length:"—"}</strong></div><div><span>{fa?"سازندگان متمایز":"Distinct manufacturers"}</span><strong>{available?manufacturers.size:"—"}</strong></div><div><span>{fa?"منبع":"Source"}</span><strong>{available?sources.size:"—"}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">REGULATORY RECORDS</p><h2>{fa?"فهرست محصولات":"Listed products"}</h2></div><span>{fa?"بر اساس داده‌های منابع نظارتی گردآوری‌شده":"From indexed records"}</span></div>
  {!available?<div className="intel-empty" role="status"><strong>{fa?"پایگاه داده موقتاً در دسترس نیست":"Registry data is temporarily unavailable"}</strong><p>{fa?"به‌دلیل اختلال اتصال یا محدودیت سهمیه پایگاه داده، وضعیت فهرست محصولات قابل تأیید نیست. این وضعیت به معنی نبود محصول تأییدشده نیست.":"The database connection or quota is currently unavailable, so the registry cannot be verified. This does not mean that no approved products exist."}</p><p><a href="https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products" target="_blank" rel="noopener noreferrer">FDA CBER · Cellular & Gene Therapy Products</a></p><p><a href="https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview" target="_blank" rel="noopener noreferrer">EMA · Advanced Therapy Medicinal Products</a></p></div>:products.length===0?<div className="intel-empty">{fa?"در پایگاه ایندکس‌شده فعلاً رکوردی ثبت نشده است. فهرست خالی به معنی نبود محصولات تأییدشده در جهان نیست.":"No records are currently indexed in PCELL. An empty index does not mean that no products are approved worldwide."}<p><a href="https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products" target="_blank" rel="noopener noreferrer">FDA CBER · Cellular & Gene Therapy Products</a></p><p><a href="https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview" target="_blank" rel="noopener noreferrer">EMA · Advanced Therapy Medicinal Products</a></p></div>:<section className="company-grid">{products.map((p,i)=><Link className="company-card" key={p.id} href={`/${lang}/products/${productSlug(p.title_en)}-${p.id}`}><div className="company-card-top"><span className="company-rank">{p.source_name||"REGULATORY SOURCE"} · {String(i+1).padStart(2,"0")}</span><span className="company-arrow">↗</span></div><h3>{p.title_en}</h3><div className="company-metrics"><span><b>{p.company||"—"}</b></span></div><p className="company-latest">{p.summary_en|| (fa?"توضیحات تکمیلی در منبع رسمی":"See official source for product details.")}</p><span className="company-count">{fa?"مشاهده شواهد و منبع":"View evidence & source"}</span></Link>)}</section>}
  <p className="intel-disclaimer">{fa?"این صفحه صرفاً فهرست منبع نظارتی را بازتاب می‌دهد؛ درج در فهرست به معنی توصیه درمانی یا مقایسه اثربخشی نیست.":"This registry reflects source listings only; inclusion is not a treatment recommendation or comparative efficacy assessment."}</p>
 </main>;
}
