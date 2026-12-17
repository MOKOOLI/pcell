import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { langs, Lang } from "@/lib/i18n";
import { getUniProtProtein } from "@/lib/uniprot";

export const revalidate = 21600;

type Pathway = {
  stId?: string;
  stIdVersion?: string;
  displayName?: string;
  isInDisease?: boolean;
  isInferred?: boolean;
  hasDiagram?: boolean;
  lastUpdatedDate?: string;
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string; geneSymbol: string }> }) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: `/pathways/${encodeURIComponent(geneSymbol)}`,
    titleFa: `مسیرهای زیستی ${geneSymbol.toUpperCase()} | PCELL`,
    titleEn: `Biological Pathway Intelligence — ${geneSymbol.toUpperCase()} | PCELL`,
    descriptionFa: "مسیرهای زیستی مرتبط با پروتئین و فرایندهای سلولی از پایگاه Reactome.",
    descriptionEn: "Protein-associated biological pathways and cellular processes from Reactome.",
  });
}

export default async function Pathways({ params }: { params: Promise<{ lang: string; geneSymbol: string }> }) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  let protein;
  try { protein = await getUniProtProtein(geneSymbol); } catch { notFound(); }
  if (!protein) notFound();

  let pathways: Pathway[] = [];
  let release = "—";
  let unavailable = false;
  try {
    const url = new URL(`https://reactome.org/ContentService/data/mapping/UniProt/${encodeURIComponent(protein.accession)}/pathways`);
    url.searchParams.set("species", "9606");
    const [mapping, version] = await Promise.all([
      fetch(url, { headers: { Accept: "application/json" }, next: { revalidate: 21600 } }),
      fetch("https://reactome.org/ContentService/data/database/version", { next: { revalidate: 21600 } }),
    ]);
    if (!mapping.ok) throw new Error("Reactome mapping unavailable");
    pathways = await mapping.json() as Pathway[];
    if (version.ok) release = (await version.text()).trim();
  } catch {
    unavailable = true;
  }

  const card: CSSProperties = {
    background: "#102536", border: "1px solid #244253", borderRadius: 14,
    padding: 18, marginTop: 14,
  };

  return <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><Link href={`/${lang}/proteins/${protein.geneSymbol}`} style={{ color: "#65d6c2", textDecoration: "none" }}>← {fa ? "بازگشت به هوش پروتئین" : "Back to protein intelligence"}</Link><Link href={`/${fa ? "en" : "fa"}/pathways/${encodeURIComponent(protein.geneSymbol)}`} className="intel-lang" style={{ color: "#69ddc6", textDecoration: "none" }}>{fa ? "English" : "فارسی"}</Link></div>
      <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / PATHWAY INTELLIGENCE</p>
      <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "12px 0 8px" }}>{protein.geneSymbol}</h1>
      <p style={{ color: "#a9c1cb", fontSize: 18 }}>{protein.proteinName} · UniProt {protein.accession}</p>
      <div style={{ ...card, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
        <span>{fa ? "منبع: Reactome Content Service" : "Source: Reactome Content Service"}</span>
        <span>{fa ? "نسخه پایگاه:" : "Database release:"} {release}</span>
        <span>{fa ? "مسیرهای مرتبط:" : "Mapped pathways:"} {pathways.length}</span>
      </div>
      {unavailable
        ? <div style={card}>{fa ? "سرویس Reactome موقتاً در دسترس نیست. لطفاً بعداً دوباره تلاش کنید." : "Reactome is temporarily unavailable. Please try again later."}</div>
        : pathways.length === 0
          ? <div style={card}>{fa ? "مسیر زیستی در این نگاشت پیدا نشد." : "No pathway mapping was returned for this protein."}</div>
          : pathways.map((item) => <article key={item.stId} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", color: "#86a4b2", fontSize: 12 }}>
                <span>{item.stId} {item.stIdVersion ? `· ${item.stIdVersion}` : ""}</span>
                <span>{item.isInDisease ? (fa ? "مرتبط با بیماری" : "Disease-associated") : (fa ? "مسیر زیستی" : "Biological pathway")}</span>
              </div>
              <h2 style={{ fontSize: 19, margin: "12px 0" }}>{item.displayName}</h2>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", color: "#a9c1cb", fontSize: 12 }}>
                <span>{item.isInferred ? (fa ? "استنباط‌شده" : "Inferred") : (fa ? "ثبت‌شده" : "Curated mapping")}</span>
                <span>{item.hasDiagram ? (fa ? "دارای نمودار" : "Diagram available") : (fa ? "بدون نمودار" : "No diagram")}</span>
                {item.lastUpdatedDate && <span>{fa ? "آخرین به‌روزرسانی:" : "Last updated:"} {item.lastUpdatedDate}</span>}
              </div>
              {item.stId && <a href={`https://reactome.org/content/detail/${item.stId}`} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 14, color: "#69ddc6" }}>{fa ? "مشاهده مسیر در Reactome ↗" : "View pathway in Reactome ↗"}</a>}
            </article>)}
      <p style={{ color: "#7895a3", fontSize: 12, lineHeight: 1.9, marginTop: 24 }}>
        {fa
          ? "ارتباط مسیر زیستی، شواهد پایگاه دانش است و به‌تنهایی اثبات‌کننده قابلیت هدف‌گیری درمانی، اثر دارویی یا اعتبار بالینی نیست."
          : "Pathway membership is a curated knowledgebase association; it does not by itself establish therapeutic actionability, drug effect or clinical validation."}
      </p>
    </div>
  </main>;
}
