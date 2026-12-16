"use client";

import { FormEvent, useState } from "react";

type Author = {
  id: string;
  name: string;
  orcid: string | null;
  institution: string | null;
  works: number;
  citations: number;
  hIndex: number | null;
};

export default function ScientistDiscoverySearch({ fa }: { fa: boolean }) {
  const [query, setQuery] = useState("");
  const [authors, setAuthors] = useState<Author[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    setError("");
    setSearched(true);
    try {
      const response = await fetch(`/api/scientists/discover?q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed.");
      setAuthors(Array.isArray(data.authors) ? data.authors : []);
    } catch (reason) {
      setAuthors([]);
      setError(reason instanceof Error ? reason.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  const number = (value: number) => value.toLocaleString(fa ? "fa-IR" : "en-US");
  return (
    <section className="scientist-discovery" aria-label={fa ? "جست‌وجوی پژوهشگران جهانی" : "Global researcher discovery"}>
      <div className="scientist-discovery-heading">
        <div><p className="eyebrow">OPENALEX · GLOBAL RESEARCH GRAPH</p>
          <h2>{fa ? "جست‌وجوی پژوهشگران در سراسر جهان" : "Discover researchers worldwide"}</h2>
          <p>{fa
            ? "نام دانشمند، دانشگاه یا حوزه پژوهشی را جست‌وجو کنید. نتایج از نمایه عمومی OpenAlex دریافت می‌شوند."
            : "Search a scientist, institution or research topic. Results are retrieved from the public OpenAlex scholarly index."}</p>
        </div>
      </div>
      <form className="scientist-discovery-form" onSubmit={search}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={100}
          placeholder={fa ? "مثلاً cell therapy، CAR-T یا نام پژوهشگر" : "e.g. cell therapy, CAR-T or a researcher name"}
          aria-label={fa ? "عبارت جست‌وجو" : "Search query"} />
        <button type="submit" disabled={busy || query.trim().length < 2}>{busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "جست‌وجو" : "Search")}</button>
      </form>
      {error && <p className="event-form-error" role="alert">{error}</p>}
      {searched && !busy && !error && authors.length === 0 && <p className="intel-empty">{fa ? "نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید." : "No researchers found. Try another query."}</p>}
      {authors.length > 0 && <div className="trial-intel-grid scientist-discovery-results">
        {authors.map((author) => <article className="intel-record" key={author.id}>
          <div className="intel-record-meta"><span>{fa ? "نمایه پژوهشی عمومی" : "Public scholarly profile"}</span><span>OpenAlex</span></div>
          <h3>{author.name}</h3>
          {author.institution && <p className="feed-source">{author.institution}</p>}
          <div className="pipeline-meta">
            <span>{fa ? "مقالات" : "Works"}: <b>{number(author.works)}</b></span>
            <span>{fa ? "استنادها" : "Citations"}: <b>{number(author.citations)}</b></span>
            {author.hIndex !== null && <span>h-index: <b>{number(author.hIndex)}</b></span>}
          </div>
          <p className="event-profile-links">
            <a href={author.id} target="_blank" rel="noopener noreferrer">OpenAlex ↗</a>
            {author.orcid && <a href={author.orcid} target="_blank" rel="noopener noreferrer">ORCID ↗</a>}
          </p>
        </article>)}
      </div>}
      <p className="intel-disclaimer">{fa
        ? "این نتایج از نمایه کتاب‌سنجی عمومی دریافت می‌شوند و به‌معنای تأیید هویت، تخصص یا وابستگی سازمانی از سوی PCELL نیستند. پروفایل‌های تأییدشده PCELL جداگانه نمایش داده می‌شوند."
        : "These are public bibliometric records, not PCELL identity, expertise or affiliation endorsements. PCELL-verified profiles are listed separately."}</p>
    </section>
  );
}
