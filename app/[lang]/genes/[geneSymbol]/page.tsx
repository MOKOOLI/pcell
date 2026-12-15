import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { langs, Lang } from "@/lib/i18n";
import { getNCBIGene } from "@/lib/ncbi-gene";

export const revalidate = 21600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; geneSymbol: string }>;
}) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return {
    title: `Gene Intelligence — ${geneSymbol.toUpperCase()} | PCELL`,
    description: lang === "fa"
      ? "اطلاعات ژن، موقعیت کروموزومی و خلاصه مرجع از پایگاه NCBI Gene."
      : "Gene identity, genomic context and curated reference summary from NCBI Gene.",
  };
}

export default async function GeneIntelligencePage({
  params,
}: {
  params: Promise<{ lang: string; geneSymbol: string }>;
}) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  let gene;
  try {
    gene = await getNCBIGene(geneSymbol);
  } catch {
    notFound();
  }
  if (!gene) notFound();

  const card: CSSProperties = {
    background: "#102536",
    border: "1px solid #244253",
    borderRadius: 14,
    padding: 18,
    minWidth: 170,
    flex: "1 1 170px",
  };
  const section: CSSProperties = {
    background: "#0c1d2b",
    border: "1px solid #203b4b",
    borderRadius: 18,
    padding: "clamp(16px,3vw,28px)",
    marginTop: 18,
  };
  const coordinate = gene.genomicStart !== null && gene.genomicEnd !== null
    ? `${gene.genomicStart.toLocaleString()} – ${gene.genomicEnd.toLocaleString()}`
    : "—";

  return (
    <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)", fontFamily: "inherit" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href={`/${lang}`} style={{ color: "#65d6c2", textDecoration: "none" }}>← {fa ? "بازگشت به PCELL" : "Back to PCELL"}</Link>
        <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / GENE INTELLIGENCE</p>
        <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "12px 0 8px" }}>{gene.symbol}</h1>
        <p style={{ color: "#a9c1cb", fontSize: 18 }}>{gene.officialName}</p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "28px 0" }}>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 25, color: "#69ddc6" }}>{gene.geneId}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "شناسه NCBI Gene" : "NCBI Gene ID"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 25 }}>{gene.chromosome || "—"}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "کروموزوم" : "Chromosome"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 18 }}>{gene.mapLocation || "—"}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "جایگاه سیتوژنتیکی" : "Cytogenetic location"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 18 }}>{gene.exonCount ?? "—"}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "تعداد اگزون در رکورد منتخب" : "Exon count in selected record"}</span>
          </div>
        </div>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "خلاصه عملکرد و زیست‌شناسی ژن" : "Gene summary"}</h2>
          <p style={{ color: "#c5d7de", lineHeight: 2, whiteSpace: "pre-line" }}>
            {gene.summary || (fa ? "خلاصه‌ای در رکورد منتخب موجود نیست." : "No summary is available in this record.")}
          </p>
        </section>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "زمینه ژنومی" : "Genomic context"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
            <div><small style={{ color: "#86a4b2" }}>{fa ? "موقعیت ثبت‌شده" : "NCBI genomic interval"}</small><p>{coordinate}</p></div>
            <div><small style={{ color: "#86a4b2" }}>{fa ? "دسترسی توالی کروموزومی" : "Chromosome accession"}</small><p>{gene.chromosomeAccession || "—"}</p></div>
            <div><small style={{ color: "#86a4b2" }}>{fa ? "نسخه حاشیه‌نویسی" : "Annotation release"}</small><p>{gene.annotationRelease || "—"}</p></div>
            <div><small style={{ color: "#86a4b2" }}>{fa ? "موجود زنده" : "Organism"}</small><p>{gene.organism} {gene.taxId ? `(TaxID ${gene.taxId})` : ""}</p></div>
          </div>
          <p style={{ color: "#86a4b2", fontSize: 12, lineHeight: 1.8 }}>
            {fa
              ? "مختصات و تعداد اگزون مطابق رکورد و نسخه حاشیه‌نویسی گزارش‌شده توسط NCBI هستند؛ برای تحلیل دقیق ژنومی، اسمبلی و رکورد مرجع را در NCBI بررسی کنید."
              : "Coordinates and exon count are reported as supplied by the selected NCBI record and annotation release. Verify the assembly and reference record before downstream genomic analysis."}
          </p>
        </section>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "نام‌های جایگزین و شناسه‌ها" : "Aliases & nomenclature"}</h2>
          <p style={{ color: "#c5d7de" }}>{fa ? "وضعیت نام‌گذاری:" : "Nomenclature status:"} {gene.nomenclatureStatus || "—"}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {[...gene.aliases, ...gene.otherDesignations].map((item) => (
              <span key={item} style={{ color: "#8ce8d7", border: "1px solid #31566a", borderRadius: 999, padding: "6px 10px", fontSize: 12 }}>{item}</span>
            ))}
            {!gene.aliases.length && !gene.otherDesignations.length && <span style={{ color: "#a9c1cb" }}>—</span>}
          </div>
        </section>

        <section style={{ ...section, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div style={{ flex: "1 1 260px" }}>
            <h2 style={{ fontSize: 20, margin: "0 0 6px" }}>{fa ? "پیوند به هوش پروتئین" : "Continue to protein intelligence"}</h2>
            <p style={{ color: "#a9c1cb", margin: 0, lineHeight: 1.8 }}>
              {fa ? "ژن و پروتئین دو سطح متفاوت از اطلاعات زیستی هستند. جزئیات پروتئین متناظر را جداگانه بررسی کنید." : "Gene and protein are distinct biological data layers. Explore the corresponding reviewed protein record separately."}
            </p>
          </div>
          <Link href={`/${lang}/proteins/${gene.symbol}`} style={{ color: "#07131f", background: "#69ddc6", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
            {fa ? "مشاهده پروتئین ↗" : "View protein ↗"}
          </Link>
        </section>


        <section style={{ ...section, marginTop: 18 }}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "کاوش شواهد مرتبط با این نماد ژنی" : "Explore evidence for this gene symbol"}</h2>
          <p style={{ color: "#a9c1cb", lineHeight: 1.8 }}>
            {fa
              ? "این پیوندها جست‌وجوهای اکتشافی بر اساس نماد ژن هستند؛ نمایش نتیجه به‌معنای اثبات ارتباط زیستی یا بالینی نیست. هر مقاله یا کارآزمایی باید جداگانه بررسی شود."
              : "These are discovery searches using the gene symbol; a returned result does not establish a biological or clinical relationship. Review each paper or trial independently."}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link href={`/${lang}/literature?q=${encodeURIComponent(gene.symbol)}`} style={{ color: "#07131f", background: "#69ddc6", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
              {fa ? "جست‌وجوی مقالات ↗" : "Search literature ↗"}
            </Link>
            <Link href={`/${lang}/trial-intelligence?q=${encodeURIComponent(gene.symbol)}`} style={{ color: "#69ddc6", border: "1px solid #31566a", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
              {fa ? "جست‌وجوی کارآزمایی‌ها ↗" : "Search clinical trials ↗"}
            </Link>
          </div>
        </section>

        <footer style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginTop: 24, color: "#7895a3", fontSize: 12 }}>
          <span>Data source: NCBI Gene / Entrez E-utilities</span>
          <a href={`https://www.ncbi.nlm.nih.gov/gene/${gene.geneId}`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>
            {fa ? "مشاهده رکورد اصلی NCBI ↗" : "View original NCBI record ↗"}
          </a>
        </footer>
      </div>
    </main>
  );
}
