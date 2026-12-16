import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import { getRegulatoryProducts, productSlug } from "@/lib/intelligence";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) return {};
  const fa = lang === "fa";
  const title = fa ? "فهرست محصولات سلولی و ژن‌درمانی | PCELL" : "Cell & Gene Therapy Product Registry | PCELL";
  const description = fa ? "محصولات سلولی و ژن‌درمانی درج‌شده در فهرست FDA CBER را همراه با سازنده و شواهد منبع‌دار بررسی کنید." : "Explore cell and gene therapy products listed by FDA CBER, with manufacturer details and source-linked evidence.";
  const canonical = `/${lang}/products`;
  return {
    title,
    description,
    alternates: { canonical, languages: { fa: "/fa/products", en: "/en/products" } },
    openGraph: {
      type: "website",
      siteName: "PCELL",
      title,
      description,
      url: `https://gcelltherapy.ir${canonical}`,
      locale: fa ? "fa_IR" : "en_US",
    },
  };
}

export const revalidate=600;
export function generateStaticParams(){return langs.map(lang=>({lang}));}
export default async function Products({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;if(!langs.includes(lang as Lang))notFound();const fa=lang==="fa";
 const products=await getRegulatoryProducts();
 const manufacturers=new Set(products.map(p=>p.company).filter(Boolean));
 const sources=new Set(products.map(p=>p.source_name).filter(Boolean));
 return <main className="intel-wrap" dir={fa?"rtl":"ltr"} lang={lang}>
  <header className="intel-header"><div><Link className="back-link" href={`/${lang}`}>← {fa?"داشبورد":"Dashboard"}</Link><p className="eyebrow">PCELL / PRODUCT REGISTRY</p><h1>{fa?"ثبت محصولات سلولی و ژن‌درمانی":"Cell & Gene Therapy Product Registry"}</h1><p className="intel-sub">{fa?"محصولات شناسایی‌شده در منابع رسمی نظارتی FDA و EMA، همراه با سازنده و پیوند به منبع":"Products identified in official FDA and EMA regulatory datasets, with manufacturer and source links."}</p></div><Link className="intel-lang" href={`/${fa?"en":"fa"}/products`}>{fa?"English":"فارسی"}</Link></header>
  <section className="intel-stats"><div><span>{fa?"محصولات ثبت‌شده":"Listed products"}</span><strong>{products.length}</strong></div><div><span>{fa?"سازندگان متمایز":"Distinct manufacturers"}</span><strong>{manufacturers.size}</strong></div><div><span>{fa?"منبع":"Source"}</span><strong>{sources.size}</strong></div></section>
  <div className="intel-section-head"><div><p className="eyebrow">REGULATORY RECORDS</p><h2>{fa?"فهرست محصولات":"Listed products"}</h2></div><span>{fa?"بر اساس داده‌های منابع نظارتی گردآوری‌شده":"From indexed records"}</span></div>
  {products.length===0?<div className="intel-empty">{fa?"هنوز رکوردی از منابع نظارتی در پایگاه ثبت نشده است. پس از اجرای گردآورنده‌های FDA و EMA، این صفحه تکمیل می‌شود.":"No regulatory product records have been indexed yet. Run the FDA and EMA collectors to populate this registry."}</div>:<section className="company-grid">{products.map((p,i)=><Link className="company-card" key={p.id} href={`/${lang}/products/${productSlug(p.title_en)}`}><div className="company-card-top"><span className="company-rank">{p.source_name||"REGULATORY SOURCE"} · {String(i+1).padStart(2,"0")}</span><span className="company-arrow">↗</span></div><h3>{p.title_en}</h3><div className="company-metrics"><span><b>{p.company||"—"}</b></span></div><p className="company-latest">{p.summary_en|| (fa?"توضیحات تکمیلی در منبع رسمی":"See official source for product details.")}</p><span className="company-count">{fa?"مشاهده شواهد و منبع":"View evidence & source"}</span></Link>)}</section>}
  <p className="intel-disclaimer">{fa?"این صفحه صرفاً فهرست منبع نظارتی را بازتاب می‌دهد؛ درج در فهرست به معنی توصیه درمانی یا مقایسه اثربخشی نیست.":"This registry reflects source listings only; inclusion is not a treatment recommendation or comparative efficacy assessment."}</p>
 </main>;
}
