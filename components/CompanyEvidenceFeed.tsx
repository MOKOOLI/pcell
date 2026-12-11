"use client";

import { useMemo, useState } from "react";
import type { PipelineStudy } from "@/lib/intelligence";

type Props = { signals: PipelineStudy[]; lang: "fa" | "en" };
type Sort = "newest" | "oldest" | "source";

const labels: Record<string, [string, string]> = {
  clinical_trial: ["کارآزمایی بالینی", "Clinical trial"],
  regulatory: ["اطلاعات نظارتی", "Regulatory"],
  company: ["اطلاعات شرکت", "Company update"],
  news: ["خبر صنعتی", "Industry news"],
  literature: ["مقاله علمی", "Scientific literature"],
  patent: ["سند پتنت", "Patent record"],
};

export default function CompanyEvidenceFeed({ signals, lang }: Props) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [modality, setModality] = useState("all");
  const [condition, setCondition] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const fmt = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium" });
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const sources = useMemo(() => [...new Set(signals.map(s => s.source_type).filter((v): v is string => Boolean(v)))].sort(), [signals]);
  const modalities = useMemo(() => [...new Set(signals.flatMap(s => (s.tags ?? []).filter(tag => /^tech:(car-t|tcr-t|nk|msc|ipsc)$/i.test(tag)).map(tag => tag.slice(5).toLowerCase())))].sort(), [signals]);
  const conditions = useMemo(() => [...new Set(signals.flatMap(s => s.conditions ?? []).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [signals]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return signals.filter(s => {
      const matchesSource = source === "all" || s.source_type === source;
      const matchesModality = modality === "all" || (s.tags ?? []).some(tag => tag.toLowerCase() === `tech:${modality}`);
      const matchesCondition = condition === "all" || (s.conditions ?? []).some(value => value.toLocaleLowerCase() === condition.toLocaleLowerCase());
      const haystack = [s.title_en, s.summary_en, s.source_name, s.company, s.evidence_field, s.evidence_value, ...(s.tags ?? [])]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesSource && matchesModality && matchesCondition && (!q || haystack.includes(q));
    }).sort((a, b) => {
      if (sort === "source") return (a.source_type || "").localeCompare(b.source_type || "") ||
        new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
      const delta = new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
      return sort === "newest" ? delta : -delta;
    });
  }, [signals, query, source, modality, condition, sort]);

  const sourceName = (value: string | null | undefined) =>
    value ? labels[value]?.[fa ? 0 : 1] ?? value.replaceAll("_", " ") : fa ? "نوع منبع ثبت نشده" : "Source type not recorded";

  const confidenceLabel = (value: string | null | undefined) => {
    if (!value) return fa ? "سطح اطمینان منبع ثبت نشده" : "Source confidence not recorded";
    const known: Record<string, [string, string]> = {
      primary_registry: ["رجیستری اولیه", "Primary registry"],
      primary_registry_record: ["رکورد رجیستری اولیه", "Primary registry record"],
      discovery_lead: ["سرنخ کشف؛ نیازمند بررسی منبع اصلی", "Discovery lead · verify primary source"],
    };
    return known[value] ? known[value][fa ? 0 : 1] : (fa ? "طبقه‌بندی منبع: " : "Source classification: ") + value.replaceAll("_", " ");
  };

  return (
    <section className="company-evidence-feed" aria-label={fa ? "مرور شواهد شرکت" : "Company evidence feed"}>
      <div className="evidence-toolbar">
        <label className="evidence-search">
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={e => setQuery(e.target.value)}
            placeholder={fa ? "جست‌وجو در عنوان، خلاصه، منبع و شواهد…" : "Search titles, summaries, sources and evidence…"}
            aria-label={fa ? "جست‌وجو در شواهد" : "Search evidence"} />
          {query && <button type="button" onClick={() => setQuery("")} aria-label={fa ? "پاک کردن" : "Clear"}>×</button>}
        </label>
        <label className="evidence-sort">
          <span>{fa ? "ترتیب نمایش" : "Sort"}</span>
          <select value={sort} onChange={e => setSort(e.target.value as Sort)}>
            <option value="newest">{fa ? "جدیدترین ابتدا" : "Newest first"}</option>
            <option value="oldest">{fa ? "قدیمی‌ترین ابتدا" : "Oldest first"}</option>
            <option value="source">{fa ? "دسته‌بندی منبع" : "Source category"}</option>
          </select>
        </label>
      </div>

      {(modalities.length > 0 || conditions.length > 0) && <div className="evidence-toolbar" style={{ marginTop: 10 }}>
        {modalities.length > 0 && <label className="evidence-sort">
          <span>{fa ? "فناوری درمانی" : "Therapeutic modality"}</span>
          <select value={modality} onChange={e => setModality(e.target.value)}>
            <option value="all">{fa ? "همه فناوری‌ها" : "All modalities"}</option>
            {modalities.map(item => <option key={item} value={item}>{item.toUpperCase()}</option>)}
          </select>
        </label>}
        {conditions.length > 0 && <label className="evidence-sort">
          <span>{fa ? "اندیکاسیون" : "Indication"}</span>
          <select value={condition} onChange={e => setCondition(e.target.value)}>
            <option value="all">{fa ? "همه اندیکاسیون‌ها" : "All indications"}</option>
            {conditions.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>}
      </div>}

      <div className="evidence-filter-row" role="group" aria-label={fa ? "فیلتر نوع منبع" : "Filter by source type"}>
        <button type="button" className={source === "all" ? "is-active" : ""} onClick={() => setSource("all")}>
          {fa ? "همه منابع" : "All sources"}
        </button>
        {sources.map(item => <button type="button" key={item} className={source === item ? "is-active" : ""}
          onClick={() => setSource(item)}>{sourceName(item)}</button>)}
        <span>{number.format(visible.length)} / {number.format(signals.length)}</span>
      </div>

      {visible.length === 0 ? (
        <div className="company-evidence-empty">
          <b>{fa ? "موردی با این فیلترها پیدا نشد" : "No evidence matches these filters"}</b>
          <p>{fa ? "عبارت جست‌وجو یا نوع منبع را تغییر دهید." : "Change the search term or source filter."}</p>
          <button type="button" onClick={() => { setQuery(""); setSource("all"); setModality("all"); setCondition("all"); setSort("newest"); }}>
            {fa ? "نمایش همه شواهد" : "Show all evidence"}
          </button>
        </div>
      ) : visible.map(s => (
        <article className="intel-record evidence-record" key={s.id}>
          <div className="intel-record-meta">
            <span>{sourceName(s.source_type)}{s.trial_phase ? ` · ${s.trial_phase}` : ""}</span>
            {s.published_at && <time dateTime={s.published_at}>{fmt.format(new Date(s.published_at))}</time>}
          </div>
          <h3><a href={s.original_url} target="_blank" rel="noopener noreferrer">{s.title_en}</a></h3>
          {s.summary_en && <p>{s.summary_en.slice(0, 520)}{s.summary_en.length > 520 ? "…" : ""}</p>}
          <div className="evidence-provenance">
            <span className="evidence-provenance-label">{fa ? "منشأ و مبنای پیوند" : "Provenance & link basis"}</span>
            {s.source_name && <span><b>{fa ? "ناشر/منبع" : "Publisher/source"}:</b> {s.source_name}</span>}
            {s.evidence_field && <span><b>{fa ? "فیلد تطبیق" : "Matched field"}:</b> {s.evidence_field}</span>}
            {s.evidence_value && <span><b>{fa ? "مقدار شواهد" : "Evidence value"}:</b> {s.evidence_value}</span>}
            {s.link_confidence && <span><b>{fa ? "مبنای پیوند" : "Link basis"}:</b> {s.link_confidence}</span>}
            <span><b>{fa ? "طبقه‌بندی اطمینان منبع" : "Source confidence classification"}:</b> {confidenceLabel(s.source_confidence)}</span>
            {!s.source_name && !s.evidence_field && !s.link_confidence && !s.source_confidence &&
              <span>{fa ? "جزئیات منشأ یا مبنای پیوند در این رکورد ثبت نشده است." : "Source provenance or link-basis details are not recorded for this item."}</span>}
          </div>
          {!!s.tags?.length && <div className="evidence-tags">{s.tags.slice(0, 6).map(tag => <span key={tag}>{tag}</span>)}</div>}
          <div className="evidence-open"><a href={s.original_url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده منبع اصلی" : "Open original source"} ↗</a></div>
        </article>
      ))}
      <p className="company-evidence-footnote">
        {fa ? "تعداد و نوع رکوردها صرفاً بازتاب داده‌های نمایه‌شده است. طبقه‌بندی اطمینان، برچسب عملیاتی منبع در سامانه است و راستی‌آزمایی محتوای خبر محسوب نمی‌شود. برچسب یا پیوند سازمانی نیز به‌تنهایی اثبات‌کننده مالکیت، مشارکت قراردادی یا کیفیت علمی نیست." :
          "Counts and record types reflect indexed data only. Source-confidence labels are operational source classifications, not verification of claim accuracy. An organization label or evidence link alone does not establish ownership, contractual involvement or scientific quality."}
      </p>
    </section>
  );
}
