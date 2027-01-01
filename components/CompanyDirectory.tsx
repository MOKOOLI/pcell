"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CompanyProfile } from "@/lib/intelligence";

type Props = { companies: CompanyProfile[]; lang: "fa" | "en" };
type Filter = "all" | "trials" | "patents" | "regulatory";
type Sort = "signals" | "trials" | "patents" | "recent";

// Preserve Unicode letters so Persian and other non-Latin organization names get stable, distinct profile URLs.
const companySlug = (name: string) => name.toLocaleLowerCase().trim().replace(/[^\\p{L}\\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export default function CompanyDirectory({ companies, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("signals");
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return companies
      .filter((organization) => {
        const matchesQuery = !q || organization.company.toLocaleLowerCase().includes(q) ||
          (organization.latest_title || "").toLocaleLowerCase().includes(q);
        const matchesFilter = filter === "all" ||
          (filter === "trials" && organization.trials > 0) ||
          (filter === "patents" && organization.patents > 0) ||
          (filter === "regulatory" && organization.regulatory > 0);
        return matchesQuery && matchesFilter;
      })
      .sort((a, b) => {
        if (sort === "trials") return b.trials - a.trials || b.total_signals - a.total_signals;
        if (sort === "patents") return b.patents - a.patents || b.total_signals - a.total_signals;
        if (sort === "recent") return new Date(b.latest_at || 0).getTime() - new Date(a.latest_at || 0).getTime();
        return b.total_signals - a.total_signals || new Date(b.latest_at || 0).getTime() - new Date(a.latest_at || 0).getTime();
      });
  }, [companies, query, filter, sort]);

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: fa ? "همه سازمان‌ها" : "All organizations" },
    { value: "trials", label: fa ? "دارای کارآزمایی" : "With trials" },
    { value: "patents", label: fa ? "دارای پتنت" : "With patents" },
    { value: "regulatory", label: fa ? "دارای سیگنال نظارتی" : "Regulatory signals" },
  ];
  const sorts: { value: Sort; label: string }[] = [
    { value: "signals", label: fa ? "بیشترین رکورد مرتبط" : "Most linked records" },
    { value: "trials", label: fa ? "بیشترین پیوند کارآزمایی" : "Most trial links" },
    { value: "patents", label: fa ? "بیشترین پیوند پتنت" : "Most patent links" },
    { value: "recent", label: fa ? "جدیدترین تاریخ فعالیت ثبت‌شده" : "Most recent indexed activity" },
  ];

  return (
    <section className="company-directory" aria-label={fa ? "فهرست سازمان‌ها" : "Organization directory"}>
      <div className="company-toolbar">
        <label className="company-search">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder={fa ? "جست‌وجوی نام سازمان یا عنوان رکورد…" : "Search organization or record title…"}
            aria-label={fa ? "جست‌وجوی سازمان‌ها" : "Search organizations"} />
          {query && <button type="button" onClick={() => setQuery("")} aria-label={fa ? "پاک کردن جست‌وجو" : "Clear search"}>×</button>}
        </label>
        <label className="company-sort">
          <span>{fa ? "مرتب‌سازی" : "Sort by"}</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {sorts.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      </div>
      <div className="company-filter-row" role="group" aria-label={fa ? "فیلتر سازمان‌ها" : "Filter organizations"}>
        {filters.map((item) => <button key={item.value} type="button" className={filter === item.value ? "is-active" : ""}
          onClick={() => setFilter(item.value)} aria-pressed={filter === item.value}>{item.label}</button>)}
        <span className="company-result-count">{number.format(visible.length)} {fa ? "از" : "of"} {number.format(companies.length)} {fa ? "سازمان" : "organizations"}</span>
      </div>
      {visible.length === 0 ? (
        <div className="company-empty-state"><span>⌕</span><b>{fa ? "نتیجه‌ای پیدا نشد" : "No matching organizations"}</b>
          <p>{fa ? "عبارت جست‌وجو یا فیلترها را تغییر دهید." : "Try another search term or change the filters."}</p>
          <button type="button" onClick={() => { setQuery(""); setFilter("all"); setSort("signals"); }}>{fa ? "پاک‌کردن فیلترها" : "Clear filters"}</button>
        </div>
      ) : (
        <div className="company-grid">
          {visible.map((organization, index) => (
            <Link className="company-card" key={organization.entity_key || organization.company}
              href={`/${lang}/companies/${companySlug(organization.company)}`}>
              <div className="company-card-top"><span className="company-rank">{String(index + 1).padStart(2, "0")}</span><span className="company-arrow" aria-hidden="true">↗</span></div>
              <h3>{organization.company}</h3>
              <div className="company-metrics">
                <span><b>{number.format(organization.trials)}</b>{fa ? " پیوند کارآزمایی" : " trial links"}</span>
                <span><b>{number.format(organization.patents)}</b>{fa ? " پیوند پتنت" : " patent links"}</span>
                <span><b>{number.format(organization.regulatory)}</b>{fa ? " سیگنال نظارتی" : " regulatory signals"}</span>
                <span><b>{number.format(organization.news)}</b>{fa ? " خبر/شرکت" : " news/company"}</span>
              </div>
              <p className="company-latest">{organization.latest_title || (fa ? "عنوان آخرین رکورد ثبت نشده" : "No recent record title")}</p>
              <div className="company-card-footer"><span className="company-count">{number.format(organization.total_signals)} {fa ? "پیوند شواهد" : "evidence links"}</span>
                <span>{organization.latest_at ? fmt.format(new Date(organization.latest_at)) : fa ? "بدون تاریخ" : "No date"}</span></div>
            </Link>
          ))}
        </div>
      )}
      <p className="company-directory-note">{fa
        ? "این فهرست بر اساس پیوندهای شواهد منتشرشده مرتب می‌شود؛ تعداد پیوندها شاخص سهم بازار، مالکیت محصول یا عملکرد سازمان نیست و ممکن است یک رکورد را برای چند سازمان بشمارد."
        : "This directory is sorted by published evidence links. Link counts are not market share, product ownership or organization performance, and the same record may be linked to more than one organization."}</p>
    </section>
  );
}
