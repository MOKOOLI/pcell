"use client";

import { FormEvent, useState } from "react";

type Author = {
  id: string;
  name: string;
  orcid: string | null;
  institution: string | null;
  works: number | null;
  citations: number | null;
  hIndex: number | null;
  cgtEvidenceCount: number;
  cgtEvidenceTitle: string;
  cgtEvidenceYear: number | null;
  source?: "OpenAlex" | "PubMed";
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
        <div><p className="eyebrow">OPENALEX + PUBMED · GLOBAL RESEARCH GRAPH</p>
          <h2>{fa ? "جست‌وجوی پژوهشگران در سراسر جهان" : "Discover researchers worldwide"}</h2>
          <p>{fa
            ? "نام دانشمند یا دانشگاه را جست‌وجو کنید؛ اگر کلید OpenAlex تنظیم نباشد، جست‌وجوی رایگان PubMed به‌صورت خودکار فعال می‌شود. فقط نویسندگانی نمایش داده می‌شوند که عنوان آثارشان شواهد مرتبط با CGT داشته باشد."
            : "Search a scientist or institution. OpenAlex is preferred when configured; otherwise a free PubMed fallback searches recent CGT-relevant publications."}</p>
        </div>
      </div>
      <form className="scientist-discovery-form" onSubmit={search}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={100}
          placeholder={fa ? "مثلاً پژوهشگر CAR-T یا نام دانشگاه" : "e.g. a CAR-T researcher or university"}
          aria-label={fa ? "عبارت جست‌وجو" : "Search query"} />
        <button type="submit" disabled={busy || query.trim().length < 2}>{busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "جست‌وجو" : "Search")}</button>
      </form>
      {error && <p className="event-form-error" role="alert">{error}</p>}
      {searched && !busy && !error && authors.length === 0 && <p className="intel-empty">{fa ? "نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید." : "No researchers found. Try another query."}</p>}
      {authors.length > 0 && <div className="trial-intel-grid scientist-discovery-results">
        {authors.map((author) => <article className="intel-record" key={author.id}>
          <div className="intel-record-meta"><span>{fa ? "نمایه پژوهشی عمومی" : "Public scholarly profile"}</span><span>{author.source || "OpenAlex"}</span></div>
          <h3>{author.name}</h3>
          {author.institution && <p className="feed-source">{author.institution}</p>}
          <p className="feed-source">{fa ? "شاهد CGT:" : "CGT evidence:"} {author.cgtEvidenceTitle}{author.cgtEvidenceYear ? " · " + author.cgtEvidenceYear : ""} · {number(author.cgtEvidenceCount)} {fa ? `اثر مرتبط در ${author.source === "PubMed" ? "۳۰" : "۱۲"} رکورد اخیر بررسی‌شده` : `relevant works among ${author.source === "PubMed" ? "up to 30 PubMed records" : "12 recent OpenAlex works"} checked`}</p>
          <div className="pipeline-meta">
            {author.works !== null && <span>{fa ? "کل آثار نمایه‌شده" : "Indexed works"}: <b>{number(author.works)}</b></span>}
            {author.citations !== null && <span>{fa ? "استنادها" : "Citations"}: <b>{number(author.citations)}</b></span>}
            {author.hIndex !== null && <span>h-index: <b>{number(author.hIndex)}</b></span>}
          </div>
          <p className="event-profile-links">
            <a href={author.id} target="_blank" rel="noopener noreferrer">{author.source === "PubMed" ? "PubMed ↗" : "OpenAlex ↗"}</a>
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
        </article>)}
      </div>}
      <p className="intel-disclaimer">{fa
        ? "این نتایج از نمایه عمومی OpenAlex هستند و صرفاً سرنخ کشف پژوهشگرند؛ هر نتیجه دست‌کم یک اثر نمایه‌شده مرتبط با سلول‌درمانی یا ژن‌درمانی دارد و به‌معنای تأیید هویت یا وابستگی سازمانی نیست."
        : "These public bibliometric records are discovery leads, not PCELL identity or affiliation endorsements. Each displayed researcher has at least one indexed CGT-related work."}</p>
    </section>
  );
}
