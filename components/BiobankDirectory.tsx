"use client";

import { useMemo, useState } from "react";
import styles from "./BiobankDirectory.module.css";
import GlobalResourceMap from "./GlobalResourceMap";
import {
  biobankKindLabels,
  biobankResources,
  type BiobankResource,
  type BiobankResourceKind,
} from "@/lib/biobank-directory";

type Lang = "fa" | "en";
const kinds: BiobankResourceKind[] = ["cord-blood-bank", "cell-therapy-processing", "research-biobank", "stem-cell-repository"];

export default function BiobankDirectory({ lang }: { lang: Lang }) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const [kind, setKind] = useState<"all" | BiobankResourceKind>("all");
  const countries = useMemo(
    () => [...new Set(biobankResources.map((item) => (fa ? item.countryFa : item.country)))].sort((a, b) => a.localeCompare(b)),
    [fa],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return biobankResources.filter((item) => {
      const countryName = fa ? item.countryFa : item.country;
      const matchesCountry = country === "all" || countryName === country;
      const matchesKind = kind === "all" || item.kind === kind;
      const searchable = [
        item.name, item.nameFa, item.country, item.countryFa, item.city, item.cityFa,
        item.summary, item.summaryFa, ...item.materials, ...item.materialsFa, ...item.services, ...item.servicesFa,
      ].join(" ").toLocaleLowerCase();
      return matchesCountry && matchesKind && (!needle || searchable.includes(needle));
    });
  }, [country, fa, kind, query]);

  const text = {
    eyebrow: fa ? "GLOBAL BIOBANK & CELL RESOURCE NETWORK" : "GLOBAL BIOBANK & CELL RESOURCE NETWORK",
    title: fa ? "شبکه جهانی بانک‌های زیستی و منابع سلولی" : "Global Biobank & Cell Resource Network",
    intro: fa
      ? "نقشه‌ای قابل جست‌وجو از بانک‌های خون بندناف، زیست‌بانک‌های پژوهشی و مراکز پردازش سلولی مرتبط با اکوسیستم سلول‌درمانی و ژن‌درمانی؛ با تفکیک روشن میان نوع مرکز و سطح شواهد."
      : "A searchable discovery layer for cord blood banks, research biobanks and cellular-therapy processing centres relevant to the cell and gene therapy ecosystem, with explicit distinctions between resource types and evidence levels.",
    search: fa ? "جست‌وجوی نام، کشور، شهر یا نوع نمونه" : "Search name, country, city or material",
    allCountries: fa ? "همه کشورها" : "All countries",
    allKinds: fa ? "همه انواع مراکز" : "All resource types",
    results: fa ? "مرکز و منبع" : "resources",
    emptyTitle: fa ? "موردی با این فیلترها پیدا نشد" : "No resources match these filters",
    emptyBody: fa ? "عبارت جست‌وجو یا فیلتر کشور و نوع مرکز را تغییر دهید." : "Try changing the search term, country or resource type.",
    official: fa ? "وب‌سایت رسمی" : "Official website",
    evidence: fa ? "سطح شواهد" : "Evidence status",
    reviewed: fa ? "آخرین بررسی منبع" : "Source reviewed",
    accreditation: fa ? "استاندارد / اعتباربخشی ثبت‌شده" : "Listed standard / accreditation",
    materials: fa ? "نمونه‌ها و مواد زیستی" : "Materials",
    services: fa ? "خدمات / ظرفیت ثبت‌شده" : "Services / listed capability",
    sources: fa ? "منابع و مراجع" : "Sources",
    caveat: fa ? "ملاحظه مهم" : "Important qualification",
    noAccreditation: fa ? "اعتباربخشی مستقلی در این پروفایل ادعا نشده است." : "No independent accreditation claim is made in this profile.",
    reset: fa ? "پاک‌کردن فیلترها" : "Clear filters",
    submit: fa ? "معرفی مرکز یا اصلاح اطلاعات" : "Suggest a resource or correction",
    submitNote: fa ? "ارسال ایمیل فقط با اقدام خود شما انجام می‌شود." : "Your email app opens only when you choose to send.",
    methodology: fa ? "روش‌شناسی و حدود داده‌ها" : "Methodology & data limits",
    methodologyBody: fa
      ? "این نسخه، فهرست اولیه و دست‌چین‌شده‌ای از رکوردهای دارای منبع عمومی است؛ نه رجیستری جامع جهانی و نه تأییدکننده صلاحیت درمانی. ثبت در یک دایرکتوری، عضویت حرفه‌ای، انطباق با استاندارد و اعتباربخشی رسمی مفاهیم متفاوتی هستند. دسترسی به نمونه، وضعیت رضایت، الزامات اخلاقی، مقررات صادرات و واردات و مناسب‌بودن برای کاربرد بالینی باید برای هر درخواست جداگانه بررسی شود."
      : "This is an initial curated set of publicly sourced records, not a complete global registry or a clinical endorsement. Directory inclusion, professional membership, standards alignment and formal accreditation are different concepts. Sample access, consent, ethics, import/export rules and clinical suitability must be assessed separately for each request.",
    type: fa ? "نوع مرکز" : "Resource type",
    country: fa ? "کشور" : "Country",
  };

  function resourceName(item: BiobankResource) {
    return fa ? item.nameFa : item.name;
  }

  return (
    <div className={styles.directory} dir={fa ? "rtl" : "ltr"} lang={lang}>
      <section className={styles.hero}>
        <div className={styles.heroOrb} aria-hidden="true" />
        <div className={styles.heroContent}>
          <p className={styles.eyebrow}>{text.eyebrow}</p>
          <h1>{text.title}</h1>
          <p className={styles.intro}>{text.intro}</p>
          <div className={styles.heroMetrics}>
            <div><strong>{biobankResources.length}</strong><span>{fa ? "رکورد اولیه" : "seed records"}</span></div>
            <div><strong>{new Set(biobankResources.map((item) => item.country)).size}</strong><span>{fa ? "کشور / منطقه" : "countries / regions"}</span></div>
            <div><strong>{kinds.length}</strong><span>{fa ? "دسته منبع" : "resource classes"}</span></div>
          </div>
        </div>
        <div className={styles.heroGraphic} aria-hidden="true">
          <div className={styles.ringOuter}><div className={styles.ringInner}><span>BIO</span><b>+</b></div></div>
          <i className={styles.nodeOne}>CB</i><i className={styles.nodeTwo}>MSC</i><i className={styles.nodeThree}>DNA</i>
        </div>
      </section>

      <section className={styles.filterPanel} aria-label={fa ? "فیلتر منابع" : "Resource filters"}>
        <label className={styles.searchLabel}>
          <span>{text.search}</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder={fa ? "مثلاً رویان، cord blood، Qatar..." : "e.g. Royan, cord blood, Qatar..."} />
        </label>
        <label>
          <span>{text.country}</span>
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="all">{text.allCountries}</option>
            {countries.map((name) => <option value={name} key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          <span>{text.type}</span>
          <select value={kind} onChange={(event) => setKind(event.target.value as "all" | BiobankResourceKind)}>
            <option value="all">{text.allKinds}</option>
            {kinds.map((value) => <option value={value} key={value}>{biobankKindLabels[lang][value]}</option>)}
          </select>
        </label>
        <div className={styles.filterFoot}>
          <span aria-live="polite">{filtered.length} {text.results}</span>
          <button type="button" onClick={() => { setQuery(""); setCountry("all"); setKind("all"); }}>{text.reset}</button>
        </div>
      </section>

      <GlobalResourceMap resources={filtered} lang={lang} />

      <section className={styles.results} aria-label={fa ? "فهرست منابع" : "Resource results"}>
        {filtered.length ? filtered.map((item) => {
          const official = item.sources.find((source) => source.role === "official");
          return (
            <article className={styles.card} key={item.id}>
              <div className={styles.cardTop}>
                <span className={styles.kind}>{fa ? item.kindLabelFa : item.kindLabel}</span>
                <span className={item.verification === "accreditor-listed" ? styles.verified : styles.listed}>
                  {fa ? item.verificationLabelFa : item.verificationLabel}
                </span>
              </div>
              <h2 dir="auto">{resourceName(item)}</h2>
              <p className={styles.location}><span dir="auto">{fa ? item.cityFa : item.city}</span><b>·</b><span dir="auto">{fa ? item.countryFa : item.country}</span></p>
              <p className={styles.summary} dir="auto">{fa ? item.summaryFa : item.summary}</p>
              {item.accreditation || item.accreditationFa ? (
                <div className={styles.accreditation}><span>{text.accreditation}</span><strong dir="auto">{fa ? item.accreditationFa : item.accreditation}</strong></div>
              ) : null}
              <div className={styles.detailGrid}>
                <div><h3>{text.materials}</h3><ul>{(fa ? item.materialsFa : item.materials).map((entry) => <li key={entry} dir="auto">{entry}</li>)}</ul></div>
                <div><h3>{text.services}</h3><ul>{(fa ? item.servicesFa : item.services).map((entry) => <li key={entry} dir="auto">{entry}</li>)}</ul></div>
              </div>
              {(item.caveat || item.caveatFa) ? <p className={styles.caveat}><strong>{text.caveat}:</strong> <span dir="auto">{fa ? item.caveatFa : item.caveat}</span></p> : null}
              <footer className={styles.cardFooter}>
                <div className={styles.sourceLinks}>
                  <span>{text.sources}:</span>
                  {item.sources.map((source) => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer" dir="auto">{source.label}</a>)}
                </div>
                <div className={styles.cardMeta}>
                  {official ? <a href={official.url} target="_blank" rel="noopener noreferrer">{text.official} ↗</a> : null}
                  <small>{text.reviewed}: <time dateTime={item.reviewedOn}>{item.reviewedOn}</time></small>
                </div>
              </footer>
            </article>
          );
        }) : (
          <div className={styles.empty} role="status"><h2>{text.emptyTitle}</h2><p>{text.emptyBody}</p></div>
        )}
      </section>

      <section className={styles.methodology}>
        <h2>{text.methodology}</h2>
        <p>{text.methodologyBody}</p>
        <a href="https://www.isber.org/page/bpr" target="_blank" rel="noopener noreferrer">ISBER Best Practices ↗</a>
        <a href="https://www.bbmri-eric.eu/biobanks/" target="_blank" rel="noopener noreferrer">BBMRI-ERIC directory ↗</a>
        <a href="https://biobanking.org/locator" target="_blank" rel="noopener noreferrer">Biobank Resource Centre locator ↗</a>
        <a href="https://irlocator.isber.org/" target="_blank" rel="noopener noreferrer">ISBER member directory ↗</a>
        <a href="https://www.factglobal.org/standards/" target="_blank" rel="noopener noreferrer">FACT Standards ↗</a>
        <a href="https://accredited.factglobal.org/" target="_blank" rel="noopener noreferrer">FACT accredited organizations ↗</a>
      </section>

      <section className={styles.submitPanel}>
        <div><h2>{text.submit}</h2><p>{text.submitNote}</p></div>
        <a href={`mailto:Gcelltherapy@gmail.com?subject=${encodeURIComponent(fa ? "معرفی مرکز برای شبکه بانک‌های زیستی PCELL" : "Resource submission for PCELL Biobank Network")}`}>{text.submit} ↗</a>
      </section>
    </div>
  );
}
