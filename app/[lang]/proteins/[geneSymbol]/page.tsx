import { localizedPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { langs, Lang } from "@/lib/i18n";
import { getUniProtProtein } from "@/lib/uniprot";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; geneSymbol: string }> }) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return localizedPageMetadata({
    lang,
    path: `/proteins/${encodeURIComponent(geneSymbol)}`,
    titleFa: `هوشمندی پروتئین ${geneSymbol.toUpperCase()} | PCELL`,
    titleEn: `Protein Intelligence — ${geneSymbol.toUpperCase()} | PCELL`,
    descriptionFa: "عملکرد پروتئین، توالی، شناسه UniProt و حاشیه‌نویسی‌های بازبینی‌شده از UniProtKB.",
    descriptionEn: "Protein function, sequence, UniProt identifiers and reviewed annotations from UniProtKB.",
  });
}

export default async function ProteinIntelligencePage({
  params,
}: {
  params: Promise<{ lang: string; geneSymbol: string }>;
}) {
  const { lang, geneSymbol } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  let protein;
  try {
    protein = await getUniProtProtein(geneSymbol);
  } catch {
    notFound();
  }
  if (!protein) notFound();

  const card: CSSProperties = {
    background: "#102536",
    border: "1px solid #244253",
    borderRadius: 14,
    padding: 18,
    minWidth: 180,
  };
  const section: CSSProperties = {
    background: "#0c1d2b",
    border: "1px solid #203b4b",
    borderRadius: 18,
    padding: "clamp(16px,3vw,28px)",
    marginTop: 18,
  };

  return (
    <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)", fontFamily: "inherit" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><Link href={`/${lang}`} style={{ color: "#65d6c2", textDecoration: "none" }}>← {fa ? "بازگشت به PCELL" : "Back to PCELL"}</Link><Link href={`/${fa ? "en" : "fa"}/proteins/${encodeURIComponent(geneSymbol)}`} className="intel-lang" style={{ color: "#69ddc6", textDecoration: "none" }}>{fa ? "English" : "فارسی"}</Link></div>
        <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / PROTEIN INTELLIGENCE</p>
        <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "12px 0 8px" }}>{protein.geneSymbol}</h1>
        <p style={{ color: "#a9c1cb", fontSize: 18 }}>{protein.proteinName}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "28px 0" }}>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 25, color: "#69ddc6" }}>{protein.accession}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "شناسه UniProt" : "UniProt accession"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 25 }}>{protein.sequenceLength?.toLocaleString() ?? "—"}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "طول توالی (اسید آمینه)" : "Sequence length (amino acids)"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 16 }}>{protein.organism}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "گونه" : "Organism"}</span>
          </div>
          <div style={card}>
            <strong style={{ display: "block", fontSize: 16, color: "#69ddc6" }}>{fa ? "بازبینی‌شده" : "Reviewed · Swiss-Prot"}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "رکورد curated" : "Expert-curated entry"}</span>
          </div>
        </div>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "عملکرد پروتئین" : "Protein function"}</h2>
          {protein.functions.length ? protein.functions.map((item, index) => (
            <p key={index} style={{ color: "#c5d7de", lineHeight: 1.9 }}>{item}</p>
          )) : <p style={{ color: "#a9c1cb" }}>{fa ? "توضیح عملکرد در رکورد منتخب موجود نیست." : "No function summary is available in this entry."}</p>}
        </section>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "مکان‌یابی سلولی" : "Subcellular location"}</h2>
          {protein.subcellularLocations.length
            ? <ul>{protein.subcellularLocations.map((item) => <li key={item} style={{ color: "#c5d7de", margin: "8px 0" }}>{item}</li>)}</ul>
            : <p style={{ color: "#a9c1cb" }}>—</p>}
        </section>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "دامنه‌های پروتئینی" : "Protein domains"}</h2>
          {protein.domains.length
            ? <div style={{ display: "grid", gap: 10 }}>{protein.domains.map((domain, index) => (
              <div key={index} style={{ background: "#102536", borderRadius: 10, padding: 12 }}>
                <strong>{domain.name}</strong>
                <span style={{ color: "#a9c1cb", marginInlineStart: 10, fontSize: 13 }}>
                  {domain.start ?? "?"}–{domain.end ?? "?"}
                </span>
              </div>
            ))}</div>
            : <p style={{ color: "#a9c1cb" }}>—</p>}
        </section>

        <section style={section}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "اصطلاحات Gene Ontology" : "Gene Ontology terms"}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {protein.goTerms.map((term) => (
              <a key={term.id} href={`https://amigo.geneontology.org/amigo/term/${term.id}`} target="_blank" rel="noreferrer" style={{ color: "#8ce8d7", border: "1px solid #31566a", borderRadius: 999, padding: "6px 10px", fontSize: 12, textDecoration: "none" }}>
                {term.id} · {term.label}
              </a>
            ))}
            {!protein.goTerms.length && <span style={{ color: "#a9c1cb" }}>—</span>}
          </div>
        </section>

        {protein.sequence && (
          <details style={{ ...section, cursor: "pointer" }}>
            <summary style={{ fontSize: 18, fontWeight: 600 }}>{fa ? "نمایش توالی آمینواسیدی" : "View amino-acid sequence"}</summary>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#a9c1cb", lineHeight: 1.7, fontSize: 12 }}>{protein.sequence.match(/.{1,60}/g)?.join("\n")}</pre>
          </details>
        )}


        <section style={{ ...section, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div style={{ flex: "1 1 260px" }}>
            <h2 style={{ fontSize: 20, margin: "0 0 6px" }}>{fa ? "مسیرهای زیستی مرتبط" : "Related biological pathways"}</h2>
            <p style={{ color: "#a9c1cb", margin: 0, lineHeight: 1.8 }}>
              {fa ? "نگاشت پروتئین به مسیرهای زیستی curated در Reactome را بررسی کنید." : "Explore curated pathway mappings for this protein in Reactome."}
            </p>
          </div>
          <Link href={`/${lang}/pathways/${protein.geneSymbol}`} style={{ color: "#07131f", background: "#69ddc6", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
            {fa ? "مشاهده مسیرها ↗" : "Explore pathways ↗"}
          </Link>
        </section>


        <section style={{ ...section, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div style={{ flex: "1 1 260px" }}>
            <h2 style={{ fontSize: 20, margin: "0 0 6px" }}>{fa ? "ساختارهای سه‌بعدی پروتئین" : "Three-dimensional protein structures"}</h2>
            <p style={{ color: "#a9c1cb", margin: 0, lineHeight: 1.8 }}>
              {fa ? "ساختارهای تجربی PDB و مدل‌های محاسباتی متناظر با شناسه UniProt را بررسی کنید." : "Explore experimental PDB structures and computed models mapped to this UniProt accession."}
            </p>
          </div>
          <Link href={`/${lang}/structures/${protein.geneSymbol}`} style={{ color: "#07131f", background: "#69ddc6", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
            {fa ? "مشاهده ساختارها ↗" : "Explore structures ↗"}
          </Link>
        </section>

        <footer style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginTop: 24, color: "#7895a3", fontSize: 12 }}>
          <span>Data source: UniProtKB / Swiss-Prot · CC BY 4.0</span>
          <a href={`https://www.uniprot.org/uniprotkb/${protein.accession}/entry`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>
            {fa ? "مشاهده رکورد اصلی UniProt ↗" : "View original UniProt record ↗"}
          </a>
        </footer>
      </div>
    </main>
  );
}
