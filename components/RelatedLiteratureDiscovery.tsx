import { searchLiterature } from "@/lib/literature-intelligence";

type Props = { term: string; lang: string };

export default async function RelatedLiteratureDiscovery({ term, lang }: Props) {
  const fa = lang === "fa";
  let works: Awaited<ReturnType<typeof searchLiterature>>["works"] = [];
  let unavailable = false;
  try {
    const result = await searchLiterature(term, 5);
    works = result.works.slice(0, 5);
  } catch {
    unavailable = true;
  }

  return (
    <section style={{ background: "#0c1d2b", border: "1px solid #203b4b", borderRadius: 18, padding: "clamp(16px,3vw,28px)", marginTop: 18 }}>
      <h2 style={{ fontSize: 21, marginTop: 0 }}>{fa ? "مقالات و شواهد علمی مرتبط با عبارت" : "Literature discovery for this term"}</h2>
      <p style={{ color: "#a9c1cb", fontSize: 13, lineHeight: 1.8 }}>
        {fa
          ? "این فهرست با جست‌وجوی متنی در Europe PMC، OpenAlex و Crossref تهیه شده است. تطبیق نام یا نماد به‌تنهایی ارتباط زیستی، رابطه علّی یا اعتبار درمانی را اثبات نمی‌کند؛ هر مقاله باید جداگانه ارزیابی شود."
          : "Results are retrieved by text search across Europe PMC, OpenAlex and Crossref. A name or symbol match alone does not establish a biological link, causality or therapeutic validity; each paper requires independent assessment."}
      </p>
      {unavailable ? (
        <p style={{ color: "#e5bf83" }}>{fa ? "سرویس‌های جست‌وجوی مقاله موقتاً در دسترس نیستند." : "Literature search providers are temporarily unavailable."}</p>
      ) : works.length === 0 ? (
        <p style={{ color: "#a9c1cb" }}>{fa ? "مقاله‌ای برای این عبارت پیدا نشد." : "No publications were found for this search term."}</p>
      ) : (
        <ul style={{ paddingInlineStart: 22, display: "grid", gap: 14 }}>
          {works.map((work) => (
            <li key={work.id} style={{ color: "#c5d7de" }}>
              <a href={work.url} target="_blank" rel="noreferrer" style={{ color: "#8ce8d7", fontWeight: 700, textDecoration: "none" }}>{work.title}</a>
              <div style={{ color: "#8da9b5", fontSize: 12, marginTop: 4 }}>
                {[work.source, work.journal, work.publicationYear, work.doi ? `DOI: ${work.doi}` : null, work.citations !== null ? `${work.citations} citations` : null].filter(Boolean).join(" · ")}
              </div>
            </li>
          ))}
        </ul>
      )}
      <a href={`/ ${lang}/literature?q=${encodeURIComponent(term)}`.replace("/ ", "/")} style={{ color: "#69ddc6", fontSize: 13, textDecoration: "none" }}>
        {fa ? "مشاهده جست‌وجوی کامل مقالات در PCELL ↗" : "Open full literature search in PCELL ↗"}
      </a>
    </section>
  );
}
