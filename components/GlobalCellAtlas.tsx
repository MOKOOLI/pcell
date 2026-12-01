"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AtlasTrial } from "@/lib/atlas";

type Props = { trials: AtlasTrial[]; lang: "fa" | "en"; refreshedAt: string; sourceAvailable: boolean };
type Site = AtlasTrial["locations"][number] & { trial: AtlasTrial };
type AtlasChange = { id: string; title: string; url: string; kind: "new" | "status" | "phase"; before?: string; after: string };
type AtlasBaseline = { id: string; title: string; url: string; status: string; phase: string[] };
type PersistentAtlasEvent = { id: number; nct_id: string; title: string; source_url: string; change_type: string; previous_data: Record<string, unknown> | null; current_data: Record<string, unknown>; detected_at: string };
type PersistentAtlasFeed = { total: number; latestMonitorRun: string | null; events: PersistentAtlasEvent[] };
const project = (lat: number, lon: number) => ({
  x: ((lon + 180) / 360) * 1000,
  y: ((90 - lat) / 180) * 500,
});
const phaseLabel = (phase: string, fa: boolean) => {
  const map: Record<string, string> = {
    EARLY_PHASE1: fa ? "فاز اولیه ۱" : "Early Phase 1",
    PHASE1: fa ? "فاز ۱" : "Phase 1",
    PHASE2: fa ? "فاز ۲" : "Phase 2",
    PHASE3: fa ? "فاز ۳" : "Phase 3",
    PHASE4: fa ? "فاز ۴" : "Phase 4",
    NA: fa ? "نامشخص" : "Not applicable",
  };
  return map[phase] ?? phase.replaceAll("_", " ");
};
const statusLabel = (status: string, fa: boolean) => {
  const map: Record<string, string> = {
    RECRUITING: fa ? "در حال جذب" : "Recruiting",
    NOT_YET_RECRUITING: fa ? "هنوز آغاز نشده" : "Not yet recruiting",
    ACTIVE_NOT_RECRUITING: fa ? "فعال، بدون جذب" : "Active, not recruiting",
    COMPLETED: fa ? "تکمیل‌شده" : "Completed",
    TERMINATED: fa ? "متوقف‌شده" : "Terminated",
    SUSPENDED: fa ? "تعلیق‌شده" : "Suspended",
    WITHDRAWN: fa ? "لغوشده" : "Withdrawn",
    ENROLLING_BY_INVITATION: fa ? "جذب با دعوت" : "Enrolling by invitation",
    UNKNOWN: fa ? "نامشخص" : "Unknown",
  };
  return map[status] ?? status.replaceAll("_", " ");
};

export default function GlobalCellAtlas({ trials, lang, refreshedAt, sourceAvailable }: Props) {
  const fa = lang === "fa";
  const router = useRouter();
  const [lastChecked, setLastChecked] = useState(refreshedAt);
  const [feedOk, setFeedOk] = useState(sourceAvailable);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState("");
  const [changes, setChanges] = useState<AtlasChange[]>([]);
  const [baselineReady, setBaselineReady] = useState(false);
  const [persistentFeed, setPersistentFeed] = useState<PersistentAtlasFeed>({ total: 0, latestMonitorRun: null, events: [] });
  useEffect(() => { let active = true; fetch("/api/atlas/events", { cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<PersistentAtlasFeed> : Promise.reject(new Error("monitor unavailable"))).then((data) => { if (active) setPersistentFeed(data); }).catch(() => { /* The live atlas remains usable when the database monitor is unavailable. */ }); return () => { active = false; }; }, []);
  useEffect(() => { const timer = window.setInterval(() => router.refresh(), 6 * 60 * 60 * 1000); return () => window.clearInterval(timer); }, [router]);
  useEffect(() => { setLastChecked(refreshedAt); setFeedOk(sourceAvailable); }, [refreshedAt, sourceAvailable]);
  const refreshFeed = async () => {
    if (refreshing) return;
    setRefreshing(true); setRefreshNote("");
    try {
      const response = await fetch("/api/atlas", { cache: "no-store" });
      if (!response.ok) throw new Error("feed unavailable");
      const snapshot = await response.json() as { checkedAt: string; sourceAvailable: boolean; successfulQueries: number; totalQueries: number; trials: AtlasTrial[] };
      const complete = snapshot.sourceAvailable && snapshot.successfulQueries === snapshot.totalQueries;
      let historyUnavailable = false;
      if (complete) {
        try {
          const storageKey = "pcell-atlas-baseline-v1";
          const previousRaw = window.localStorage.getItem(storageKey);
          const current: AtlasBaseline[] = snapshot.trials.map((trial) => ({ id: trial.id, title: trial.title, url: trial.url, status: trial.status, phase: trial.phase }));
          if (previousRaw) {
            const previous = JSON.parse(previousRaw) as AtlasBaseline[];
            if (!Array.isArray(previous)) throw new Error("invalid saved baseline");
            const previousById = new Map(previous.map((item) => [item.id, item]));
            const nextChanges: AtlasChange[] = [];
            for (const trial of current) {
              const old = previousById.get(trial.id);
              if (!old) nextChanges.push({ id: trial.id, title: trial.title, url: trial.url, kind: "new", after: trial.status });
              else {
                if (old.status !== trial.status) nextChanges.push({ id: trial.id, title: trial.title, url: trial.url, kind: "status", before: old.status, after: trial.status });
                if (JSON.stringify([...old.phase].sort()) !== JSON.stringify([...trial.phase].sort())) nextChanges.push({ id: trial.id, title: trial.title, url: trial.url, kind: "phase", before: old.phase.join(", ") || "NA", after: trial.phase.join(", ") || "NA" });
              }
            }
            setChanges(nextChanges.slice(0, 30)); setBaselineReady(true);
          } else { setChanges([]); setBaselineReady(false); }
          window.localStorage.setItem(storageKey, JSON.stringify(current));
        } catch {
          setChanges([]);
          setBaselineReady(false);
          historyUnavailable = true;
        }
      }
      setLastChecked(snapshot.checkedAt); setFeedOk(complete);
      setRefreshNote(historyUnavailable ? (fa ? "داده دریافت شد؛ ذخیره سابقه تغییرات در این مرورگر در دسترس نیست." : "Data fetched; change history storage is unavailable in this browser.") : complete ? (fa ? `اتصال موفق: ${snapshot.successfulQueries} از ${snapshot.totalQueries} درخواست منبع` : `Source reachable: ${snapshot.successfulQueries}/${snapshot.totalQueries} queries`) : (fa ? `اتصال کامل نیست (${snapshot.successfulQueries}/${snapshot.totalQueries})؛ داده قبلی حفظ شد.` : `Partial source response (${snapshot.successfulQueries}/${snapshot.totalQueries}); existing data retained.`));
      if (complete) router.refresh();
    } catch { setFeedOk(false); setRefreshNote(fa ? "به‌روزرسانی ناموفق بود؛ داده قبلی حفظ شد." : "Refresh failed; existing data was retained."); }
    finally { setRefreshing(false); }
  };
  const [country, setCountry] = useState("all");
  const [phase, setPhase] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Site | null>(null);
  const [showAll, setShowAll] = useState(false);

  const allSites = useMemo(() => trials.flatMap((trial) => trial.locations.map((location) => ({ ...location, trial }))), [trials]);
  const countries = useMemo(() => [...new Set(allSites.map((site) => site.country).filter(Boolean))].sort((a,b) => a.localeCompare(b)), [allSites]);
  const visibleSites = useMemo(() => allSites.filter((site) =>
    (country === "all" || site.country === country) &&
    (phase === "all" || site.trial.phase.includes(phase)) &&
    (status === "all" || site.status === status)
  ), [allSites, country, phase, status]);
  const visibleTrials = useMemo(() => new Set(visibleSites.map((site) => site.trial.id)).size, [visibleSites]);
  const countryStats = useMemo(() => {
    const counts = new Map<string, number>();
    visibleSites.forEach((site) => counts.set(site.country, (counts.get(site.country) ?? 0) + 1));
    return [...counts.entries()].sort((a,b) => b[1] - a[1]).slice(0, 7);
  }, [visibleSites]);
  const shownSites = showAll ? visibleSites : visibleSites.slice(0, 8);
  const phases = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4", "NA"];
  const statuses = [...new Set(allSites.map((site) => site.status))].sort();
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const refreshDate = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(refreshedAt));

  const reset = () => { setCountry("all"); setPhase("all"); setStatus("all"); setSelected(null); };

  return (
    <section className="atlas-shell" dir={fa ? "rtl" : "ltr"}>
      <div className="atlas-heading">
        <div>
          <span className="section-overline">GLOBAL CLINICAL LANDSCAPE</span>
          <h2>{fa ? "اطلس جهانی کارآزمایی‌های سلول‌درمانی" : "Global Cell Therapy Atlas"}</h2>
          <p>{fa ? "کاوش در محل اجرای مطالعات ثبت‌شده، وضعیت جذب و مراحل توسعه بالینی." : "Explore registered study sites, recruitment status and clinical development phases."}</p>
        </div>
        <div className="atlas-source-mark"><span className="atlas-live-dot" />{feedOk ? (fa ? "اتصال کامل به منبع" : "SOURCE FULLY AVAILABLE") : (fa ? "اتصال ناقص؛ داده قبلی حفظ می‌شود" : "SOURCE DEGRADED · KEEPING LAST DATA")}<b>ClinicalTrials.gov</b><small>{fa ? `آخرین بررسی: ${new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastChecked))}` : `Last checked: ${new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastChecked))}`}</small><button type="button" className="atlas-reset" onClick={refreshFeed} disabled={refreshing}>{refreshing ? (fa ? "در حال بررسی..." : "Checking...") : (fa ? "بررسی و تازه‌سازی ↻" : "Check & refresh ↻")}</button>{refreshNote && <small role="status">{refreshNote}</small>}</div>
      </div>

      {persistentFeed.total > 0 && <section className="atlas-list-panel" aria-live="polite">
        <div className="atlas-list-heading"><b>{fa ? "تاریخچه مرکزی تغییرات پایش‌شده" : "Central monitored change history"}</b><span>{number.format(persistentFeed.total)} {fa ? "رویداد ثبت‌شده" : "recorded events"}</span></div>
        <div className="atlas-site-list">{persistentFeed.events.slice(0, 8).map((event) => {
          const changedFields = event.change_type.split(",").map((field) => field.trim()).filter(Boolean);
          const before = event.previous_data ?? {};
          const after = event.current_data ?? {};
          const details = changedFields.slice(0, 3).map((field) => {
            const oldValue = before[field];
            const newValue = after[field];
            const fmt = (value: unknown) => value == null || value === "" ? "—" : Array.isArray(value) ? value.join(", ") : String(value);
            return `${field}: ${fmt(oldValue)} → ${fmt(newValue)}`;
          }).join(" · ");
          return <article className="atlas-site-row" key={event.id}>
            <span className="atlas-site-index">{event.nct_id}</span>
            <div className="atlas-site-copy"><b>{event.title}</b><small>{details || event.change_type} · {new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.detected_at))}</small></div>
            <a href={event.source_url} target="_blank" rel="noopener noreferrer">{fa ? "رکورد اصلی ↗" : "Registry ↗"}</a>
          </article>;
        })}</div>
        <div className="atlas-list-heading"><span>{fa ? `آخرین اجرای پایش: ${persistentFeed.latestMonitorRun ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(persistentFeed.latestMonitorRun)) : "—"}` : `Latest monitor run: ${persistentFeed.latestMonitorRun ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(persistentFeed.latestMonitorRun)) : "—"}`}</span><a href={`/${lang}/alerts`}>{fa ? "مشاهده همه رویدادها ↗" : "View full history ↗"}</a></div>
      </section>}
      {changes.length > 0 && <section className="atlas-list-panel" aria-live="polite">
        <div className="atlas-list-heading"><b>{fa ? "تغییرات شناسایی‌شده نسبت به بررسی قبلی" : "Changes detected since previous check"}</b><span>{changes.length} {fa ? "تغییر" : "changes"}</span></div>
        <div className="atlas-site-list">{changes.map((change, index) => <article className="atlas-site-row" key={change.id + change.kind + index}>
          <span className="atlas-site-index">{change.kind === "new" ? "NEW" : change.kind === "status" ? "STATUS" : "PHASE"}</span>
          <div className="atlas-site-copy"><b>{change.title}</b><small>{change.id} · {change.kind === "new" ? (fa ? "مطالعه جدید در نمونه بازیابی‌شده" : "Newly observed in retrieved sample") : `${change.before} → ${change.after}`}</small></div>
          <a href={change.url} target="_blank" rel="noopener noreferrer">{fa ? "جزئیات ↗" : "Details ↗"}</a>
        </article>)}</div>
      </section>}
      {baselineReady && changes.length === 0 && refreshNote && <p className="atlas-disclaimer">{fa ? "در مقایسه با آخرین نمونه ذخیره‌شده، مطالعه جدید یا تغییر وضعیت/فاز شناسایی نشد." : "No new studies or status/phase changes were detected against the previously saved snapshot."}</p>}
            <div className="atlas-filterbar">
        <label><span>{fa ? "کشور" : "Country"}</span><select value={country} onChange={(e) => { setCountry(e.target.value); setSelected(null); }}><option value="all">{fa ? "همه کشورها" : "All countries"}</option>{countries.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
        <label><span>{fa ? "فاز مطالعه" : "Trial phase"}</span><select value={phase} onChange={(e) => { setPhase(e.target.value); setSelected(null); }}><option value="all">{fa ? "همه فازها" : "All phases"}</option>{phases.map((item) => <option value={item} key={item}>{phaseLabel(item, fa)}</option>)}</select></label>
        <label><span>{fa ? "وضعیت جذب" : "Recruitment status"}</span><select value={status} onChange={(e) => { setStatus(e.target.value); setSelected(null); }}><option value="all">{fa ? "همه وضعیت‌ها" : "All statuses"}</option>{statuses.map((item) => <option value={item} key={item}>{statusLabel(item, fa)}</option>)}</select></label>
        <button type="button" className="atlas-reset" onClick={reset}>{fa ? "پاک‌سازی فیلترها" : "Reset filters"} ↺</button>
      </div>

      <div className="atlas-kpis">
        <div><span>{fa ? "مطالعات منحصربه‌فرد" : "Unique studies"}</span><b>{number.format(visibleTrials)}</b></div>
        <div><span>{fa ? "مراکز دارای مختصات" : "Geocoded study sites"}</span><b>{number.format(visibleSites.length)}</b></div>
        <div><span>{fa ? "کشورهای پوشش‌داده‌شده" : "Countries represented"}</span><b>{number.format(new Set(visibleSites.map((site) => site.country)).size)}</b></div>
        <div><span>{fa ? "مطالعات در حال جذب" : "Recruiting sites"}</span><b>{number.format(visibleSites.filter((site) => ["RECRUITING", "ENROLLING_BY_INVITATION"].includes(site.status)).length)}</b></div>
      </div>

      <div className="atlas-content">
        <div className="atlas-map-panel">
          <div className="atlas-map-top"><b>{fa ? "پراکندگی جغرافیایی مراکز مطالعات" : "Geographic distribution of study sites"}</b><span>{fa ? "برای مشاهده جزئیات روی نقطه بزنید" : "Select a marker to inspect a study site"}</span></div>
          <div className="atlas-map" role="group" aria-label={fa ? "نقشه جهانی مراکز مطالعات بالینی" : "World map of clinical study locations"}>
            <svg viewBox="0 0 1000 500" role="img" aria-label="World map">
              <defs>
                <pattern id="atlas-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="rgba(129,169,180,.12)" strokeWidth="1"/></pattern>
                <linearGradient id="atlas-land" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#285766" stopOpacity=".78"/><stop offset="1" stopColor="#183a4a" stopOpacity=".88"/></linearGradient>
              </defs>
              <rect width="1000" height="500" fill="url(#atlas-grid)"/>
              <g fill="url(#atlas-land)" stroke="#4e7d89" strokeOpacity=".38" strokeWidth="1.5">
                <path d="M66 93 L105 66 164 57 195 76 231 75 252 99 245 126 222 139 211 166 188 176 174 205 151 220 132 207 113 181 91 174 78 146 55 130Z"/>
                <path d="M224 220 L250 228 269 255 265 291 249 324 243 360 224 394 209 374 204 339 187 306 191 270Z"/>
                <path d="M424 102 L447 83 481 88 495 106 482 121 454 125 437 117Z"/>
                <path d="M445 139 L475 128 506 145 520 176 510 214 494 252 478 288 458 275 448 239 430 206 427 170Z"/>
                <path d="M494 91 L534 70 588 67 630 77 674 70 720 87 767 83 814 104 856 119 882 151 864 171 827 163 804 181 773 176 751 197 718 189 693 209 661 201 635 180 605 187 581 167 551 175 529 148 503 137Z"/>
                <path d="M568 197 L604 184 640 197 663 224 651 255 625 281 594 274 575 247 558 218Z"/>
                <path d="M776 293 L807 278 845 288 866 311 851 335 817 342 786 326Z"/>
                <path d="M893 207 L912 197 927 211 919 231 899 233Z"/>
                <path d="M354 67 L374 55 393 63 388 80 367 83Z"/>
                <path d="M948 258 L960 250 970 261 964 278 950 277Z"/>
              </g>
              <g stroke="rgba(126,171,184,.22)" strokeDasharray="3 7" fill="none">
                <path d="M0 125H1000M0 250H1000M0 375H1000"/>
                <path d="M250 0V500M500 0V500M750 0V500"/>
              </g>
            </svg>
            {visibleSites.map((site, index) => {
              const point = project(site.lat, site.lon);
              return <button key={`${site.trial.id}-${site.city}-${site.country}-${index}`} type="button" className={selected?.trial.id === site.trial.id && selected.city === site.city ? "atlas-marker selected" : "atlas-marker"} style={{ left: `${point.x / 10}%`, top: `${point.y / 5}%` }} onClick={() => setSelected(site)} aria-label={`${site.city}, ${site.country}: ${site.trial.title}`} title={`${site.city}, ${site.country}`}><i /></button>;
            })}
            {visibleSites.length === 0 && <div className="atlas-no-points">{fa ? "برای فیلتر انتخاب‌شده، مرکز دارای مختصات موجود نیست." : "No geocoded study sites match these filters."}</div>}
            <div className="atlas-map-legend"><i/> {fa ? "محل ثبت‌شده مطالعه" : "Registered study location"}</div>
          </div>
          {selected && <div className="atlas-selected">
            <button type="button" className="atlas-close" onClick={() => setSelected(null)} aria-label={fa ? "بستن" : "Close"}>×</button>
            <span className="atlas-selected-kicker">{fa ? "جزئیات مرکز انتخاب‌شده" : "SELECTED STUDY SITE"}</span>
            <b>{selected.trial.title}</b>
            <span>{[selected.facility, selected.city, selected.state, selected.country].filter(Boolean).join(" · ")}</span>
            <span>{selected.trial.sponsor} · {selected.trial.id}</span>
            <div><small>{phaseLabel(selected.trial.phase[0] ?? "NA", fa)}</small><small>{statusLabel(selected.status, fa)}</small><a href={selected.trial.url} target="_blank" rel="noopener noreferrer">ClinicalTrials.gov ↗</a></div>
          </div>}
        </div>

        <aside className="atlas-side-panel">
          <div className="atlas-side-heading"><b>{fa ? "کشورهای پرتراکم" : "Leading countries"}</b><span>{fa ? "بر اساس تعداد مراکز" : "By geocoded sites"}</span></div>
          {countryStats.length ? countryStats.map(([name, count], index) => <button type="button" className={country === name ? "atlas-country active" : "atlas-country"} key={name} onClick={() => { setCountry(country === name ? "all" : name); setSelected(null); }}><span className="atlas-country-rank">0{index+1}</span><span className="atlas-country-name">{name}</span><b>{number.format(count)}</b></button>) : <p className="atlas-no-data">{fa ? "داده مکانی در دسترس نیست." : "No location data available."}</p>}
          <div className="atlas-source-card"><span>{fa ? "منبع داده" : "DATA PROVIDER"}</span><b>U.S. National Library of Medicine</b><a href="https://clinicaltrials.gov/" target="_blank" rel="noopener noreferrer">ClinicalTrials.gov ↗</a><small>{fa ? `زمان ایجاد نمای اطلس: ${refreshDate}` : `Atlas snapshot rendered: ${refreshDate}`}</small></div>
        </aside>
      </div>

      <div className="atlas-list-panel">
        <div className="atlas-list-heading"><b>{fa ? "مطالعات و مراکز قابل مشاهده" : "Visible studies & sites"}</b><span>{number.format(visibleSites.length)} {fa ? "مرکز" : "sites"}</span></div>
        <div className="atlas-site-list">
          {shownSites.map((site, index) => <article className="atlas-site-row" key={`${site.trial.id}-${site.city}-${index}`}>
            <span className="atlas-site-index">{String(index+1).padStart(2,"0")}</span>
            <div className="atlas-site-copy"><b>{site.trial.title}</b><small>{[site.facility, site.city, site.country].filter(Boolean).join(" · ")}</small></div>
            <span className="atlas-site-phase">{phaseLabel(site.trial.phase[0] ?? "NA", fa)}</span>
            <span className="atlas-site-status">{statusLabel(site.status, fa)}</span>
            <a href={site.trial.url} target="_blank" rel="noopener noreferrer" aria-label={fa ? "مشاهده مطالعه" : "Open trial"}>↗</a>
          </article>)}
        </div>
        {visibleSites.length > 8 && <button className="atlas-show-more" type="button" onClick={() => setShowAll(!showAll)}>{showAll ? (fa ? "نمایش کمتر" : "Show less") : (fa ? "نمایش همه مراکز" : "Show all sites")} ↓</button>}
      </div>
      <p className="atlas-disclaimer">{fa ? "این اطلس فقط مطالعات بازیابی‌شده از ClinicalTrials.gov را نمایش می‌دهد که مختصات جغرافیایی منتشرشده دارند. نقطه‌ها محل اجرای ثبت‌شده مطالعه‌اند، نه دفتر مرکزی حامی. این داده‌ها کل جهان یا همه کارآزمایی‌ها را پوشش نمی‌دهند." : "This atlas shows only records retrieved from ClinicalTrials.gov with published geographic coordinates. Markers represent registered study sites, not sponsor headquarters. Coverage is not exhaustive of all registries or global activity."}</p>
    </section>
  );
}
