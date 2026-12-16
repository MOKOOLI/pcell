"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type Organization = {
  rorId: string;
  name: string;
  names: Array<{ value?: string; types?: string[] }>;
  types: string[];
  status: string;
  country: string | null;
  countryCode: string | null;
  city: string | null;
  websites: string[];
  domains: string[];
  established: number | null;
};

export default function OrganizationDiscoverySearch({ fa }: { fa: boolean }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Organization[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true); setError(""); setSearched(true);
    try {
      const response = await fetch(`/api/organizations?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Organization search failed.");
      setItems(Array.isArray(data.organizations) ? data.organizations : []);
      setSource(typeof data.source === "string" ? data.source : "ROR");
    } catch (reason) {
      setItems([]);
      setError(reason instanceof Error ? reason.message : "Organization search failed.");
    } finally { setBusy(false); }
  }

  return <section className="scientist-discovery" aria-label={fa ? "جست‌وجوی مراکز علمی" : "Research organization discovery"}>
    <div className="scientist-discovery-heading"><div>
      <p className="eyebrow">ROR · RESEARCH ORGANIZATION REGISTRY</p>
      <h2>{fa ? "کشف دانشگاه‌ها و مراکز پژوهشی جهان" : "Discover universities & research organizations"}</h2>
      <p>{fa ? "نام دانشگاه، بیمارستان، شرکت زیست‌فناوری یا مرکز پژوهشی را جست‌وجو کنید." : "Search universities, hospitals, biotechnology companies and research institutes in the public ROR registry."}</p>
    </div></div>
    <form className="scientist-discovery-form" onSubmit={search}>
      <input value={query} onChange={e => setQuery(e.target.value)} minLength={2} maxLength={160}
        placeholder={fa ? "مثلاً Royan Institute، Harvard یا cell therapy" : "e.g. Royan Institute, Harvard or cell therapy"}
        aria-label={fa ? "نام سازمان" : "Organization name"} />
      <button type="submit" disabled={busy || query.trim().length < 2}>{busy ? (fa ? "در حال جست‌وجو…" : "Searching…") : (fa ? "جست‌وجوی سازمان" : "Search organizations")}</button>
    </form>
    {error && <p className="event-form-error" role="alert">{error}</p>}
    {searched && !busy && !error && items.length === 0 && <p className="intel-empty">{fa ? "سازمانی پیدا نشد؛ عبارت دیگری را امتحان کنید." : "No organizations found. Try another query."}</p>}
    {items.length > 0 && <div className="trial-intel-grid scientist-discovery-results">
      {items.map(item => <article className="intel-record" key={item.rorId}>
        <div className="intel-record-meta"><span>{fa ? "شناسه معتبر ROR" : "ROR registry record"}</span><span>{item.status}</span></div>
        <h3><Link href={`/${fa ? "fa" : "en"}/organizations/${(item.rorId || "").split("/").filter(Boolean).pop() || ""}`}>{item.name}</Link></h3>
        <p className="feed-source">{[item.city, item.country].filter(Boolean).join(" · ") || (fa ? "مکان ثبت نشده" : "Location not listed")}</p>
        <div className="pipeline-meta">
          {item.types.slice(0, 3).map(type => <span key={type}>{type}</span>)}
          {item.established && <span>{fa ? "تأسیس" : "Established"}: {item.established}</span>}
        </div>
        <p className="event-profile-links"><a href={item.rorId} target="_blank" rel="noopener noreferrer">ROR ↗</a>
          {item.websites.slice(0, 2).map(site => <a href={site} target="_blank" rel="noopener noreferrer" key={site}>{new URL(site).hostname} ↗</a>)}</p>
        {item.domains.length > 0 && <p className="intel-disclaimer">{item.domains.slice(0, 4).join(" · ")}</p>}
      </article>)}
    </div>}
    <p className="intel-disclaimer">{fa
      ? "منبع: Research Organization Registry (ROR). این رکوردها هویت ثبتی و نام سازمان را معرفی می‌کنند و به‌تنهایی تأییدکننده محصولات، مجوزهای درمانی، کیفیت پژوهش یا همکاری با PCELL نیستند."
      : `Source: ${source || "Research Organization Registry (ROR)"}. Registry records identify organizations; they do not validate products, clinical approvals, research quality or any affiliation with PCELL.`}</p>
  </section>;
}
