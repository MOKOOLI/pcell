import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, Lang } from "@/lib/i18n";
import EvidenceProvenance from "@/components/EvidenceProvenance";
import { getOpenTargetsDisease } from "@/lib/open-targets-disease";
import ClinicalTrialsDiscovery from "@/components/ClinicalTrialsDiscovery";
import RelatedLiteratureDiscovery from "@/components/RelatedLiteratureDiscovery";

export const revalidate = 21600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; diseaseId: string }>;
}) {
  const { lang, diseaseId } = await params;
  if (!langs.includes(lang as Lang)) return {};
  try {
    const disease = await getOpenTargetsDisease(diseaseId);
    if (!disease) return {};
    return {
      title: `${disease.name} — Disease Intelligence | PCELL`,
      description: lang === "fa"
        ? `پرونده بیماری ${disease.name} بر اساس شناسه و داده مرجع Open Targets.`
        : `Disease reference profile for ${disease.name}, sourced from Open Targets.`,
      alternates: { canonical: `/${lang}/diseases/${encodeURIComponent(disease.id)}` },
      openGraph: {
        title: `${disease.name} | PCELL`,
        description: lang === "fa" ? "پرونده مرجع بیماری در PCELL." : "Reference disease intelligence profile in PCELL.",
        type: "article",
      },
    };
  } catch {
    return {};
  }
}

export default async function DiseaseIntelligencePage({
  params,
}: {
  params: Promise<{ lang: string; diseaseId: string }>;
}) {
  const { lang, diseaseId } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  let disease;
  try {
    disease = await getOpenTargetsDisease(diseaseId);
  } catch {
    notFound();
  }
  if (!disease) notFound();

  return (
    <main dir={fa ? "rtl" : "ltr"} lang={lang} style={{ minHeight: "100vh", background: "#07131f", color: "#e8f3f5", padding: "clamp(20px,5vw,64px)", fontFamily: "inherit" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <Link href={`/${lang}/intelligence`} style={{ color: "#65d6c2", textDecoration: "none" }}>
          ← {fa ? "بازگشت به هوش علمی PCELL" : "Back to PCELL Intelligence"}
        </Link>
        <p style={{ color: "#65d6c2", letterSpacing: ".14em", fontSize: 12, marginTop: 36 }}>PCELL / DISEASE INTELLIGENCE</p>
        <h1 style={{ fontSize: "clamp(32px,6vw,56px)", margin: "12px 0" }}>{disease.name}</h1>
        <p style={{ color: "#8ce8d7", fontSize: 13 }}>{disease.id}</p>

        <section style={{ background: "#0c1d2b", border: "1px solid #203b4b", borderRadius: 18, padding: "clamp(16px,3vw,28px)", marginTop: 24 }}>
          <h2 style={{ fontSize: 21, marginTop: 0 }}>{fa ? "شرح مرجع بیماری" : "Reference disease description"}</h2>
          <p style={{ color: "#c5d7de", lineHeight: 2, whiteSpace: "pre-line" }}>
            {disease.description || (fa ? "در رکورد مرجع، شرح متنی برای این بیماری ارائه نشده است." : "No textual description is available in the selected reference record.")}
          </p>
        </section>

        <ClinicalTrialsDiscovery term={disease.name} field="condition" lang={lang} />
        <RelatedLiteratureDiscovery term={disease.name} lang={lang} />
        <EvidenceProvenance lang={lang} discoveryTerm={disease.name} sources={[{ name: "Open Targets", identifier: disease.id, url: `https://platform.opentargets.org/disease/${encodeURIComponent(disease.id)}`, role: fa ? "شناسه مرجع بیماری" : "Authoritative disease reference identifier" }]} />


        <section style={{ background: "#102536", border: "1px solid #244253", borderRadius: 14, padding: 18, marginTop: 16 }}>
          <strong style={{ display: "block", color: "#69ddc6", fontSize: 18 }}>{fa ? "منبع داده" : "Data provenance"}</strong>
          <p style={{ color: "#a9c1cb", lineHeight: 1.8 }}>
            {fa
              ? "این صفحه یک نمای مرجع از Open Targets است. وجود نام بیماری در این پایگاه به‌تنهایی تشخیص بالینی، علت بیماری یا اثربخشی درمان را اثبات نمی‌کند."
              : "This is a reference view from Open Targets. Presence in this database alone does not establish a clinical diagnosis, disease causality or treatment efficacy."}
          </p>
          <a href={`https://platform.opentargets.org/disease/${encodeURIComponent(disease.id)}`} target="_blank" rel="noreferrer" style={{ color: "#69ddc6" }}>
            {fa ? "مشاهده رکورد اصلی در Open Targets ↗" : "View source record at Open Targets ↗"}
          </a>
        </section>
      </div>
    </main>
  );
}
