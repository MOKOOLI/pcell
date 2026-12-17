import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { langs, Lang } from "@/lib/i18n";
import { getProteinStructures } from "@/lib/rcsb-structures";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; geneSymbol: string }> }) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: `/structures/${encodeURIComponent(geneSymbol)}`,
    titleFa: `ساختارهای مولکولی ${geneSymbol.toUpperCase()} | PCELL`,
    titleEn: `Molecular Structure Intelligence — ${geneSymbol.toUpperCase()} | PCELL`,
    descriptionFa: "ساختارهای تجربی و مدل‌های محاسباتی پروتئین از RCSB PDB، همراه با روش تعیین ساختار و پوشش توالی.",
    descriptionEn: "Experimental protein structures and computed models from RCSB PDB, including experimental methods and sequence coverage.",
  });
}

export default async function Structures({ params }: { params: Promise<{ lang: string; geneSymbol: string }> }) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  let data;
  try { data = await getProteinStructures(geneSymbol); } catch { notFound(); }
  if (!data) notFound();

  const card: CSSProperties = {
    background: "#102536", border: "1px solid #244253", borderRadius: 14,
    padding: 18, marginTop: 14,
  };
  const date = (value: string | null) => value ? new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" }).format(new Date(value)) : "—";

  return <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><Link href={`/${lang}/proteins/${data.geneSymbol}`} style={{ color: "#65d6c2", textDecoration: "none" }}>← {fa ? "بازگشت به هوش پروتئین" : "Back to protein intelligence"}</Link><Link href={`/${fa ? "en" : "fa"}/structures/${encodeURIComponent(geneSymbol)}`} className="intel-lang" style={{ color: "#69ddc6", textDecoration: "none" }}>{fa ? "English" : "فارسی"}</Link></div>
      <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / STRUCTURE INTELLIGENCE</p>
      <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "12px 0 8px" }}>{data.geneSymbol}</h1>
      <p style={{ color: "#a9c1cb", fontSize: 18 }}>{data.proteinName} · UniProt {data.uniprotAccession}</p>
      <div style={{ ...card, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
        <span>{fa ? "ساختارهای بازیابی‌شده:" : "Retrieved structures:"} {data.count}</span>
        <span>{fa ? "کل تطبیق‌ها در RCSB:" : "Total RCSB matches:"} {data.totalHits}</span>
        <span>Source: RCSB PDB</span>
      </div>
      {data.structures.length === 0
        ? <div style={card}>{fa ? "ساختار یا مدل متناظری برای این شناسه UniProt پیدا نشد." : "No matching structure or model was found for this UniProt accession."}</div>
        : data.structures.map((item) => <article key={item.id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", color: "#86a4b2", fontSize: 12 }}>
              <span>{item.id}</span>
              <span>{item.modelType === "experimental" ? (fa ? "ساختار تجربی" : "Experimental structure") : item.modelType === "computed" ? (fa ? "مدل محاسباتی" : "Computed model") : (fa ? "نوع نامشخص" : "Model type unknown")}</span>
            </div>
            <h2 style={{ fontSize: 19, margin: "12px 0" }}>{item.title}</h2>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", color: "#a9c1cb", fontSize: 12 }}>
              {item.method && <span>{fa ? "روش:" : "Method:"} {item.method}</span>}
              {item.resolutionAngstrom !== null && <span>{fa ? "تفکیک‌پذیری:" : "Resolution:"} {item.resolutionAngstrom} Å</span>}
              {item.releaseDate && <span>{fa ? "انتشار:" : "Released:"} {date(item.releaseDate)}</span>}
              {item.sequenceLength !== null && <span>{fa ? "طول توالی:" : "Sequence length:"} {item.sequenceLength}</span>}
              {item.uniprotCoverage !== null && <span>{fa ? "پوشش توالی UniProt:" : "UniProt coverage:"} {Math.round(item.uniprotCoverage * 100)}%</span>}
            </div>
            {item.entityDescription && <p style={{ color: "#c5d7de" }}>{item.entityDescription}</p>}
            {item.citationTitle && <p style={{ color: "#a9c1cb", fontSize: 13 }}>{item.citationTitle}{item.citationYear ? ` (${item.citationYear})` : ""}</p>}
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 14 }}>
              <a href={item.rcsbUrl} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>{fa ? "مشاهده در RCSB ↗" : "Open in RCSB ↗"}</a>
              {item.doi && <a href={`https://doi.org/${item.doi}`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>DOI: {item.doi} ↗</a>}
            </div>
          </article>)}
      <p style={{ color: "#7895a3", fontSize: 12, lineHeight: 1.9, marginTop: 24 }}>
        {fa
          ? "ساختار تجربی، مدل محاسباتی و پوشش بخشی از توالی را از هم تفکیک کنید. وجود مدل به‌تنهایی اثبات‌کننده شکل کامل پروتئین در غشای سلول، دسترسی اپی‌توپ یا قابلیت اتصال درمانی نیست."
          : "Experimental structures, computed models and partial sequence coverage are distinct evidence types. A model alone does not establish the full native membrane conformation, epitope accessibility or therapeutic binding."}
      </p>
    </div>
  </main>;
}
