import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import EvidenceProvenance from "@/components/EvidenceProvenance";
import { getOpenTargetsTarget } from "@/lib/open-targets";
import ClinicalTrialsDiscovery from "@/components/ClinicalTrialsDiscovery";
import RelatedLiteratureDiscovery from "@/components/RelatedLiteratureDiscovery";
import SourceUnavailable from "@/components/SourceUnavailable";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; ensemblId: string }> }) {
  const { lang, ensemblId } = await params;
  if (!langs.includes(lang as Lang)) return {};
  return {
    title: `Target Intelligence — ${ensemblId} | PCELL`,
    description: lang === "fa"
      ? "شواهد ارتباط ژن و بیماری از پلتفرم Open Targets در PCELL."
      : "Gene–disease association evidence from Open Targets Platform in PCELL.",
  };
}

export default async function TargetIntelligencePage({
  params,
}: {
  params: Promise<{ lang: string; ensemblId: string }>;
}) {
  const { lang, ensemblId } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";

  let target;
  try {
    target = await getOpenTargetsTarget(ensemblId);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid ")) notFound();
    return (
      <SourceUnavailable
        lang={lang}
        source="Open Targets"
        backHref={`/${lang}`}
        retryHref={`/${lang}/targets/${encodeURIComponent(ensemblId)}`}
      />
    );
  }
  if (!target) notFound();

  const score = (value: number) => value.toFixed(3);
  return (
    <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)", fontFamily: "inherit" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href={`/${lang}`} style={{ color: "#65d6c2", textDecoration: "none" }}>← {fa ? "بازگشت به PCELL" : "Back to PCELL"}</Link>
        <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / TARGET INTELLIGENCE</p>
        <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "12px 0 8px" }}>{target.approvedSymbol}</h1>
        <p style={{ color: "#a9c1cb", fontSize: 18 }}>{target.approvedName || target.id}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "28px 0" }}>
          <div style={{ background: "#102536", border: "1px solid #244253", borderRadius: 14, padding: 18, minWidth: 180 }}>
            <strong style={{ display: "block", fontSize: 30, color: "#69ddc6" }}>{target.associatedDiseases.count.toLocaleString()}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "ارتباط بیماری گزارش‌شده" : "Disease associations reported"}</span>
          </div>
          <div style={{ background: "#102536", border: "1px solid #244253", borderRadius: 14, padding: 18, minWidth: 180 }}>
            <strong style={{ display: "block", fontSize: 30 }}>{target.associatedDiseases.rows.length}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "نتیجه نمایش‌داده‌شده" : "Associations displayed"}</span>
          </div>
          <div style={{ background: "#102536", border: "1px solid #244253", borderRadius: 14, padding: 18, minWidth: 180 }}>
            <strong style={{ display: "block", fontSize: 16 }}>{target.id}</strong>
            <span style={{ color: "#a9c1cb", fontSize: 13 }}>{fa ? "شناسه Ensembl" : "Ensembl identifier"}</span>
          </div>
        </div>

        <section style={{ background: "#0c1d2b", border: "1px solid #203b4b", borderRadius: 18, padding: "clamp(16px,3vw,28px)" }}>
          <h2 style={{ fontSize: 22, marginTop: 0 }}>{fa ? "بیماری‌های مرتبط و شواهد" : "Associated diseases & evidence"}</h2>
          <p style={{ color: "#a9c1cb", fontSize: 13, lineHeight: 1.8 }}>
            {fa
              ? "امتیاز ارتباط، امتیاز تجمیعی Open Targets است و احتمال ابتلا یا اثربخشی درمان را نشان نمی‌دهد."
              : "Association scores are aggregated Open Targets evidence scores; they are not disease probabilities or treatment-efficacy estimates."}
          </p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640, textAlign: fa ? "right" : "left" }}>
              <thead><tr style={{ color: "#8eabb8", borderBottom: "1px solid #294656" }}>
                <th style={{ padding: 12 }}>{fa ? "بیماری" : "Disease"}</th>
                <th style={{ padding: 12 }}>{fa ? "امتیاز ارتباط" : "Association score"}</th>
                <th style={{ padding: 12 }}>{fa ? "منابع شواهد" : "Evidence sources"}</th>
              </tr></thead>
              <tbody>
                {target.associatedDiseases.rows.map((row) => (
                  <tr key={row.disease.id} style={{ borderBottom: "1px solid #1b3544" }}>
                    <td style={{ padding: 12 }}>
                      <Link href={`/${lang}/diseases/${encodeURIComponent(row.disease.id)}`} style={{ color: "#8ce8d7", textDecoration: "none", fontWeight: 700 }}>
                        {row.disease.name}
                      </Link>
                      <small style={{ display: "block", color: "#7895a3", marginTop: 4 }}>{row.disease.id}</small>
                    </td>
                    <td style={{ padding: 12, color: "#69ddc6", fontVariantNumeric: "tabular-nums" }}>{score(row.score)}</td>
                    <td style={{ padding: 12, color: "#a9c1cb", fontSize: 12 }}>
                      {row.datasourceScores.map((item) => `${item.id} (${score(item.score)})`).join(" · ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ClinicalTrialsDiscovery term={target.approvedSymbol} field="intervention" lang={lang} />
        <RelatedLiteratureDiscovery term={target.approvedSymbol} lang={lang} />
        <EvidenceProvenance lang={lang} discoveryTerm={target.approvedSymbol} sources={[{ name: "Open Targets", identifier: target.id, url: `https://platform.opentargets.org/target/${encodeURIComponent(target.id)}`, role: fa ? "شناسه Ensembl هدف در رکورد مرجع" : "Ensembl target identifier in the reference record" }]} />


        <section style={{ background: "#0c1d2b", border: "1px solid #203b4b", borderRadius: 18, padding: "clamp(16px,3vw,28px)", marginTop: 18 }}>
          <h2 style={{ fontSize: 20, margin: "0 0 8px" }}>{fa ? "پرونده ژن در PCELL" : "Gene record in PCELL"}</h2>
          <p style={{ color: "#a9c1cb", lineHeight: 1.8 }}>
            {fa
              ? "این هدف مولکولی با نماد تأییدشده زیر در NCBI Gene قابل بررسی است. این پیوند برای پیمایش بین دو منبع مرجع است و به‌تنهایی به معنای یکسان‌بودن شناسه‌ها یا تأیید ارتباط بیماری نیست."
              : "Explore the NCBI Gene reference record for this target using its approved symbol. This is a navigation link between reference records; it does not imply identifier equivalence or validate a disease association."}
          </p>
          <Link href={`/${lang}/genes/${encodeURIComponent(target.approvedSymbol)}`} style={{ display: "inline-block", color: "#07131f", background: "#69ddc6", padding: "11px 16px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>
            {fa ? "مشاهده پرونده ژن ↗" : "Open gene intelligence ↗"}
          </Link>
        </section>

        <footer style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginTop: 24, color: "#7895a3", fontSize: 12 }}>
          <span>Data source: Open Targets Platform · 26.12 API</span>
          <a href={`https://platform.opentargets.org/target/${target.id}`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>
            {fa ? "مشاهده رکورد اصلی در Open Targets ↗" : "View original Open Targets record ↗"}
          </a>
        </footer>
      </div>
    </main>
  );
}
