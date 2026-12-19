import { extractExplicitRecordIdentifiers } from "@/lib/external-identifiers.mjs";

type Props = {
  title: string;
  summary?: string | null;
  url?: string | null;
  externalId?: string | null;
  lang: "fa" | "en";
};

export default function RecordIdentifiers({ title, summary, url, externalId, lang }: Props) {
  const ids = extractExplicitRecordIdentifiers({ title, summary, url, externalId });
  const fa = lang === "fa";
  const entries = [
    ...ids.dois.map((value) => ({ label: "DOI", value, href: `https://doi.org/${value}` })),
    ...ids.pmids.map((value) => ({ label: "PMID", value, href: `https://pubmed.ncbi.nlm.nih.gov/${value}/` })),
    ...ids.ncts.map((value) => ({ label: "NCT", value, href: `https://clinicaltrials.gov/study/${value}` })),
  ];
  if (!entries.length) return null;

  return (
    <div className="record-identifiers" aria-label={fa ? "شناسه‌های صریح موجود در رکورد" : "Explicit identifiers present in this record"}
      style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 9, alignItems: "center" }}>
      <span style={{ color: "#8199a6", fontSize: ".62rem" }}>
        {fa ? "شناسه‌های موجود در متن رکورد؛ ارتباط محتوایی مستقلاً تأیید نشده:" : "IDs found in the record text; contextual relevance is not independently verified:"}
      </span>
      {entries.map((item) => (
        <a key={item.label + item.value} href={item.href} target="_blank" rel="noopener noreferrer"
          style={{ color: "#9de8d7", border: "1px solid rgba(88,224,194,.24)", borderRadius: 7, padding: "3px 7px", fontSize: ".64rem", textDecoration: "none" }}>
          {item.label}: {item.value} ↗
        </a>
      ))}
    </div>
  );
}
