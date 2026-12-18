"use client";

import { FormEvent, useState } from "react";

type Author = {
  id: string;
  profileUrl: string;
  source: "OpenAlex" | "Europe PMC";
  name: string;
  orcid: string | null;
  institution: string | null;
  works: number;
  citations: number;
  hIndex: number | null;
  cgtEvidenceCount: number;
  cgtEvidenceTitle: string;
  cgtEvidenceYear: number | null;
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
        <div><p className="eyebrow">GLOBAL RESEARCH GRAPH · CGT EVIDENCE</p>
          <h2>{fa ? "جست‌وجوی پژوهشگران در سراسر جهان" : "Discover researchers worldwide"}</h2>
          <p>{fa
            ? "نام دانشمند یا مؤسسه را جست‌وجو کنید؛ نتایج فقط در صورت وجود آثار نمایه‌شده با شواهد سلول‌درمانی یا ژن‌درمانی نمایش داده می‌شوند."
            : "Search a scientist or institution. Results appear only when indexed publications contain cell- or gene-therapy evidence. Europe PMC provides a free fallback when OpenAlex is unavailable."}</p>
        </div>
      </div>
      <form className="scientist-discovery-form" onSubmit={search}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={100}
          placeholder={fa ? "مثلاً Jennifer Doudna یا نام دانشگاه" : "e.g. Jennifer Doudna or Stanford University"}
          aria-label={fa ? "عبارت جست‌وجو" : "Search query"} />
        <button type="submit" disabled={busy || query.trim().length < 2}>{busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "جست‌وجو" : "Search")}</button>
      </form>
      {error && <p className="event-form-error" role="alert">{error}</p>}
      {searched && !busy && !error && authors.length === 0 && <p className="intel-empty">{fa ? "نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید." : "No researchers found. Try another query."}</p>}
      {authors.length > 0 && <div className="trial-intel-grid scientist-discovery-results">
        {authors.map((author) => {
          const openAlex = author.source === "OpenAlex";
          return <article className="intel-record" key={author.id}>
            <div className="intel-record-meta"><span>{fa ? "سرنخ پژوهشی عمومی" : "Public research lead"}</span><span>{author.source}</span></div>
            <h3>{author.name}</h3>
            {author.institution && <p className="feed-source">{author.institution}</p>}
            <p className="feed-source">{fa ? "شاهد CGT:" : "CGT evidence:"} {author.cgtEvidenceTitle}{author.cgtEvidenceYear ? " · " + author.cgtEvidenceYear : ""} · {number(author.cgtEvidenceCount)} {fa ? "اثر مرتبط بررسی‌شده" : "relevant indexed works found"}</p>
            <div className="pipeline-meta">
              <span>{fa ? (openAlex ? "کل مقالات" : "آثار مرتبط یافت‌شده") : (openAlex ? "Total works" : "Relevant works found")}: <b>{number(author.works)}</b></span>
              <span>{fa ? (openAlex ? "استنادها" : "استناد آثار منطبق") : (openAlex ? "Citations" : "Citations on matched works")}: <b>{number(author.citations)}</b></span>
              {author.hIndex !== null && <span>h-index: <b>{number(author.hIndex)}</b></span>}
            </div>
            <p className="event-profile-links">
              <a href={author.profileUrl} target="_blank" rel="noopener noreferrer">{author.source} ↗</a>
              {author.orcid && <a href={author.orcid} target="_blank" rel="noopener noreferrer">ORCID ↗</a>}
              <a href={`/${fa ? "fa" : "en"}/scientists?${new URLSearchParams({
                name: author.name,
                institution: author.institution || "",
                orcid: author.orcid || "",
                researcherId: author.id,
              }).toString()}#scientist-profile-form`}>
                {fa ? "درخواست تأیید و ساخت پروفایل ↗" : "Request profile verification ↗"}
              </a>
            </p>
          </article>;
        })}
      </div>}
      <p className="intel-disclaimer">{fa
        ? "این نتایج سرنخ‌های کشف پژوهشگر از نمایه‌های عمومی هستند، نه تأیید هویت یا وابستگی سازمانی. پروفایل عمومی فقط پس از بررسی و تأیید PCELL منتشر می‌شود."
        : "These public bibliographic records are discovery leads, not PCELL identity or affiliation endorsements. Public profiles require separate editorial verification."}</p>
    </section>
  );
}
