"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AtlasTrial } from "@/lib/atlas";

type Props = { trials: AtlasTrial[]; lang: "fa" | "en"; refreshedAt: string; sourceAvailable: boolean };
type Site = AtlasTrial["locations"][number] & { trial: AtlasTrial };
type AtlasChange = { id: string; title: string; url: string; kind: "new" | "status" | "phase"; before?: string; after: string };
type AtlasBaseline = { id: string; title: string; url: string; status: string; phase: string[] };
type PersistentAtlasEvent = { id: number; nct_id: string; title: string; source_url: string; change_type: string; previous_data: Record<string, unknown> | null; current_data: Record<string, unknown>; detected_at: string };
type PersistentAtlasFeed = { total: number; latestMonitorRun: string | null; events: PersistentAtlasEvent[] };
type WorldGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };
type WorldGeoJson = { features: Array<{ geometry: WorldGeometry }> };
type AtlasCluster = { x: number; y: number; sites: Site[] };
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
  const [countrySearch, setCountrySearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const clustersRef = useRef<AtlasCluster[]>([]);
  const countryPathsRef = useRef<Path2D[]>([]);
  const dragRef = useRef<{ pointerId: number; lastX: number; lastY: number; moved: boolean } | null>(null);
  const suppressMapClickRef = useRef(false);
  const [worldGeoJson, setWorldGeoJson] = useState<WorldGeoJson | null>(null);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const mapAnimationRef = useRef<number | null>(null);
  const animateMapTo = (zoom: number, pan: { x: number; y: number }) => {
    if (mapAnimationRef.current !== null) window.cancelAnimationFrame(mapAnimationRef.current);
    const fromZoom = mapZoom;
    const fromPan = mapPan;
    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 460);
      const eased = 1 - Math.pow(1 - progress, 3);
      setMapZoom(fromZoom + (zoom - fromZoom) * eased);
      setMapPan({ x: fromPan.x + (pan.x - fromPan.x) * eased, y: fromPan.y + (pan.y - fromPan.y) * eased });
      if (progress < 1) mapAnimationRef.current = window.requestAnimationFrame(tick);
      else mapAnimationRef.current = null;
    };
    mapAnimationRef.current = window.requestAnimationFrame(tick);
  };
  useEffect(() => () => {
    if (mapAnimationRef.current !== null) window.cancelAnimationFrame(mapAnimationRef.current);
  }, []);


  useEffect(() => {
    let active = true;
    Promise.all(Array.from({ length: 7 }, (_, index) =>
      fetch(`/data/world-countries-50m-${index + 1}.geojson`)
        .then((response) => response.ok ? response.json() as Promise<WorldGeoJson> : Promise.reject(new Error("world boundaries unavailable")))
    ))
      .then((parts) => {
        if (active) setWorldGeoJson({ features: parts.flatMap((part) => part.features) });
      })
      .catch(() => { if (active) setWorldGeoJson(null); });
    return () => { active = false; };
  }, []);



  const allSites = useMemo(() => trials.flatMap((trial) => trial.locations.map((location) => ({ ...location, trial }))), [trials]);
  const countries = useMemo(() => [...new Set(allSites.map((site) => site.country).filter(Boolean))].sort((a,b) => a.localeCompare(b)), [allSites]);
  const visibleSites = useMemo(() => allSites.filter((site) =>
    (country === "all" || site.country === country) &&
    (phase === "all" || site.trial.phase.includes(phase)) &&
    (status === "all" || site.status === status)
  ), [allSites, country, phase, status]);

  useEffect(() => {
    if (!worldGeoJson) { countryPathsRef.current = []; return; }
    countryPathsRef.current = worldGeoJson.features.map((feature) => {
      const path = new Path2D();
      const polygons = feature.geometry.type === "Polygon"
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;
      for (const polygon of polygons) {
        for (const ring of polygon) {
          ring.forEach(([longitude, latitude], index) => {
            const x = ((longitude + 180) / 360) * 1000;
            const y = ((90 - latitude) / 180) * 500;
            if (index === 0) path.moveTo(x, y);
            else path.lineTo(x, y);
          });
          path.closePath();
        }
      }
      return path;
    });
  }, [worldGeoJson]);

  useEffect(() => {
    const canvas = mapCanvasRef.current;
    const host = mapHostRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !host || !context) return;
    const draw = () => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const width = rect.width;
      const height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;

      context.save();
      context.translate(cx + mapPan.x, cy + mapPan.y);
      context.scale(mapZoom, mapZoom);
      context.translate(-cx, -cy);
      context.lineWidth = 0.7 / mapZoom;
      context.strokeStyle = "rgba(105,157,169,.58)";
      context.fillStyle = "rgba(38,83,99,.88)";

      context.beginPath();
      for (const latitude of [-60, -30, 0, 30, 60]) {
        const y = ((90 - latitude) / 180) * height;
        context.moveTo(0, y);
        context.lineTo(width, y);
      }
      for (const longitude of [-120, -60, 0, 60, 120]) {
        const x = ((longitude + 180) / 360) * width;
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      context.strokeStyle = "rgba(105,157,169,.18)";
      context.lineWidth = 0.6 / mapZoom;
      context.stroke();

      context.restore();

      context.save();
      context.translate(cx + mapPan.x, cy + mapPan.y);
      context.scale(mapZoom, mapZoom);
      context.translate(-cx, -cy);
      context.scale(width / 1000, height / 500);
      context.lineWidth = (0.7 * 1000) / (width * mapZoom);
      for (const countryPath of countryPathsRef.current) {
        context.fillStyle = "rgba(38,83,99,.88)";
        context.strokeStyle = "rgba(105,157,169,.58)";
        context.fill(countryPath, "evenodd");
        context.stroke(countryPath);
      }
      context.restore();

      const buckets = new Map<string, AtlasCluster>();
      for (const site of visibleSites) {
        const baseX = ((site.lon + 180) / 360) * width;
        const baseY = ((90 - site.lat) / 180) * height;
        const x = cx + (baseX - cx) * mapZoom + mapPan.x;
        const y = cy + (baseY - cy) * mapZoom + mapPan.y;
        if (x < -16 || x > width + 16 || y < -16 || y > height + 16) continue;
        const key = `${Math.floor(x / 28)}:${Math.floor(y / 28)}`;
        const existing = buckets.get(key);
        if (existing) existing.sites.push(site);
        else buckets.set(key, { x, y, sites: [site] });
      }
      const clusters = [...buckets.values()];
      clustersRef.current = clusters;
      for (const cluster of clusters) {
        const count = cluster.sites.length;
        const radius = count > 1 ? Math.min(13, 5 + Math.log2(count) * 1.25) : 4;
        context.beginPath();
        context.arc(cluster.x, cluster.y, radius, 0, Math.PI * 2);
        context.fillStyle = count > 1 ? "rgba(42,190,169,.82)" : "rgba(99,231,200,.92)";
        context.fill();
        context.lineWidth = 1;
        context.strokeStyle = "rgba(221,255,247,.85)";
        context.stroke();
        if (count > 1) {
          context.fillStyle = "#06242b";
          context.font = "600 9px system-ui, sans-serif";
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText(count > 999 ? "999+" : String(count), cluster.x, cluster.y);
        }
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(host);
    return () => observer.disconnect();
  }, [visibleSites, worldGeoJson, mapZoom, mapPan]);
  const visibleTrials = useMemo(() => new Set(visibleSites.map((site) => site.trial.id)).size, [visibleSites]);
  const countryStats = useMemo(() => {
    const counts = new Map<string, number>();
    allSites.filter((site) => (phase === "all" || site.trial.phase.includes(phase)) && (status === "all" || site.status === status)).forEach((site) => counts.set(site.country, (counts.get(site.country) ?? 0) + 1));
    return [...counts.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [allSites, phase, status]);
  const searchedCountries = useMemo(() => countryStats.filter(([name]) => name.toLocaleLowerCase().includes(countrySearch.trim().toLocaleLowerCase())), [countryStats, countrySearch]);
  const selectedCountrySites = useMemo(() => country === "all" ? [] : allSites.filter((site) => site.country === country && (phase === "all" || site.trial.phase.includes(phase)) && (status === "all" || site.status === status)), [allSites, country, phase, status]);
  const selectedCountryStats = useMemo(() => ({
    studies: new Set(selectedCountrySites.map((site) => site.trial.id)).size,
    cities: new Set(selectedCountrySites.map((site) => site.city).filter(Boolean)).size,
    facilities: new Set(selectedCountrySites.map((site) => site.facility).filter(Boolean)).size,
    recruiting: selectedCountrySites.filter((site) => ["RECRUITING", "ENROLLING_BY_INVITATION"].includes(site.status)).length,
  }), [selectedCountrySites]);
  const shownSites = showAll ? visibleSites : visibleSites.slice(0, 8);
  const phases = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4", "NA"];
  const statuses = [...new Set(allSites.map((site) => site.status))].sort();
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const refreshDate = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(refreshedAt));

  const focusCountry = (name: string) => {
    const sites = allSites.filter((site) => site.country === name && (phase === "all" || site.trial.phase.includes(phase)) && (status === "all" || site.status === status));
    setCountry(name);
    setSelected(null);
    if (!sites.length) return;
    const host = mapHostRef.current;
    if (!host) return;
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const xs = sites.map((site) => ((site.lon + 180) / 360) * width);
    const ys = sites.map((site) => ((90 - site.lat) / 180) * height);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const spanX = Math.max(maxX - minX, width * 0.035);
    const spanY = Math.max(maxY - minY, height * 0.035);
    const nextZoom = Math.max(1.35, Math.min(8, (width * 0.72) / spanX, (height * 0.72) / spanY));
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    animateMapTo(nextZoom, { x: width / 2 - (width / 2 + (midX - width / 2) * nextZoom), y: height / 2 - (height / 2 + (midY - height / 2) * nextZoom) });
  };
  const reset = () => { setCountry("all"); setPhase("all"); setStatus("all"); setSelected(null); setCountrySearch(""); setMapZoom(1); setMapPan({ x: 0, y: 0 }); };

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
        <div><span>{fa ? "مراکز در حال جذب" : "Recruiting sites"}</span><b>{number.format(visibleSites.filter((site) => ["RECRUITING", "ENROLLING_BY_INVITATION"].includes(site.status)).length)}</b></div>
      </div>

      <div className="atlas-content">
        <div className="atlas-map-panel">
          <div className="atlas-map-top"><b>{fa ? "پراکندگی جغرافیایی مراکز مطالعات" : "Geographic distribution of study sites"}</b><span>{fa ? "برای مشاهده جزئیات روی نقطه بزنید" : "Select a marker to inspect a study site"}</span></div>
          <div
            ref={mapHostRef}
            className="atlas-map"
            role="group"
            aria-label={fa ? "نقشه تعاملی مراکز کارآزمایی‌های بالینی" : "Interactive clinical-trial site map"}
            onWheel={(event) => {
              event.preventDefault();
              const rect = event.currentTarget.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const y = event.clientY - rect.top;
              const nextZoom = Math.max(1, Math.min(12, mapZoom * (event.deltaY < 0 ? 1.18 : 1 / 1.18)));
              const ratio = nextZoom / mapZoom;
              setMapPan({ x: x - rect.width / 2 - (x - rect.width / 2 - mapPan.x) * ratio, y: y - rect.height / 2 - (y - rect.height / 2 - mapPan.y) * ratio });
              setMapZoom(nextZoom);
            }}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              dragRef.current = { pointerId: event.pointerId, lastX: event.clientX, lastY: event.clientY, moved: false };
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              const dx = event.clientX - drag.lastX;
              const dy = event.clientY - drag.lastY;
              if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
              if (drag.moved) setMapPan((current) => ({ x: current.x + dx, y: current.y + dy }));
              drag.lastX = event.clientX;
              drag.lastY = event.clientY;
            }}
            onPointerUp={(event) => {
              if (dragRef.current?.pointerId === event.pointerId) {
                suppressMapClickRef.current = dragRef.current.moved;
                dragRef.current = null;
              }
            }}
            onPointerCancel={() => { dragRef.current = null; }}
            onClick={(event) => {
              if (suppressMapClickRef.current) { suppressMapClickRef.current = false; return; }
              const rect = event.currentTarget.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const y = event.clientY - rect.top;
              let nearest: AtlasCluster | null = null;
              let nearestDistance = 30 * 30;
              for (const cluster of clustersRef.current) {
                const distance = (cluster.x - x) ** 2 + (cluster.y - y) ** 2;
                if (distance < nearestDistance) { nearest = cluster; nearestDistance = distance; }
              }
              if (!nearest) return;
              if (nearest.sites.length > 1 && mapZoom < 10) {
                const nextZoom = Math.min(10, mapZoom * 2);
                const ratio = nextZoom / mapZoom;
                setMapPan({ x: -(nearest.x - rect.width / 2 - mapPan.x) * ratio, y: -(nearest.y - rect.height / 2 - mapPan.y) * ratio });
                setMapZoom(nextZoom);
                return;
              }
              const chosen = nearest.sites.reduce((best, site) => {
                const sx = rect.width / 2 + (((site.lon + 180) / 360) * rect.width - rect.width / 2) * mapZoom + mapPan.x;
                const sy = rect.height / 2 + (((90 - site.lat) / 180) * rect.height - rect.height / 2) * mapZoom + mapPan.y;
                const bx = rect.width / 2 + (((best.lon + 180) / 360) * rect.width - rect.width / 2) * mapZoom + mapPan.x;
                const by = rect.height / 2 + (((90 - best.lat) / 180) * rect.height - rect.height / 2) * mapZoom + mapPan.y;
                return (sx - x) ** 2 + (sy - y) ** 2 < (bx - x) ** 2 + (by - y) ** 2 ? site : best;
              }, nearest.sites[0]);
              setSelected(chosen);
            }}
          >
            <canvas ref={mapCanvasRef} className="atlas-map-canvas" role="img" aria-label={fa ? "مرزهای کشورها و خوشه‌های مراکز مطالعات" : "Country boundaries and clustered study-site markers"} />
            {!worldGeoJson && <div className="atlas-map-loading">{fa ? "در حال بارگذاری مرزهای جغرافیایی..." : "Loading geographic boundaries..."}</div>}
            {visibleSites.length === 0 && <div className="atlas-no-points">{fa ? "برای فیلتر انتخاب‌شده، مرکز دارای مختصات موجود نیست." : "No geocoded study sites match these filters."}</div>}
            <div className="atlas-map-controls" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
              <button type="button" aria-label={fa ? "بزرگ‌نمایی" : "Zoom in"} onClick={() => { const next = Math.min(12, mapZoom * 1.5); const ratio = next / mapZoom; setMapPan((current) => ({ x: current.x * ratio, y: current.y * ratio })); setMapZoom(next); }}>+</button>
              <button type="button" aria-label={fa ? "کوچک‌نمایی" : "Zoom out"} onClick={() => { const next = Math.max(1, mapZoom / 1.5); const ratio = next / mapZoom; setMapPan((current) => ({ x: current.x * ratio, y: current.y * ratio })); setMapZoom(next); }}>−</button>
              <button type="button" aria-label={fa ? "بازنشانی نقشه" : "Reset map"} onClick={() => { setMapZoom(1); setMapPan({ x: 0, y: 0 }); }}>⌖</button>
              <small>{Math.round(mapZoom * 100)}%</small>
            </div>
            <div className="atlas-map-legend"><i/> {fa ? "مرکز مطالعه ثبت‌شده · عدد نشان‌دهنده تعداد مراکز خوشه" : "Registered study sites · cluster numbers show site counts"}</div>
            <div className="atlas-map-attribution">Natural Earth 1:50m · ClinicalTrials.gov</div>
          </div>
          {selected && <div className="atlas-selected">
            <button type="button" className="atlas-close" onClick={() => setSelected(null)} aria-label={fa ? "بستن" : "Close"}>×</button>
            <span className="atlas-selected-kicker">{fa ? "پرونده مرکز / محل اجرای مطالعه" : "STUDY SITE PROFILE"}</span>
            <b>{selected.facility || (fa ? "نام مرکز در منبع ثبت نشده" : "Facility not reported")}</b>
            <span>{[selected.city, selected.state, selected.country].filter(Boolean).join(" · ") || (fa ? "موقعیت جغرافیایی ثبت‌شده" : "Registered geographic location")}</span>
            <div className="atlas-detail-grid">
              <span><small>{fa ? "مطالعه" : "Study"}</small><b>{selected.trial.title}</b></span>
              <span><small>{fa ? "حامی اصلی" : "Lead sponsor"}</small><b>{selected.trial.sponsor}</b></span>
              <span><small>{fa ? "شناسه ثبت" : "Registry ID"}</small><b>{selected.trial.id}</b></span>
              <span><small>{fa ? "شرایط / حوزه‌ها" : "Conditions"}</small><b>{selected.trial.conditions.length ? selected.trial.conditions.join("، ") : "—"}</b></span>
              <span><small>{fa ? "آخرین به‌روزرسانی رکورد" : "Record last updated"}</small><b>{selected.trial.updated || "—"}</b></span>
              <span><small>{fa ? "نشانی خیابانی" : "Street address"}</small><b>{fa ? "در رکورد عمومی منبع ارائه نشده" : "Not provided in the public registry"}</b></span>
            </div>
            <div><small>{phaseLabel(selected.trial.phase[0] ?? "NA", fa)}</small><small>{statusLabel(selected.status, fa)}</small><a href={selected.trial.url} target="_blank" rel="noopener noreferrer">{fa ? "مشاهده رکورد رسمی ↗" : "Open official registry ↗"}</a></div>
          </div>}
        </div>

        <aside className="atlas-side-panel">
          <div className="atlas-side-heading"><b>{fa ? "کاوش کشورها" : "Explore countries"}</b><span>{fa ? number.format(countryStats.length) + " کشور" : number.format(countryStats.length) + " countries"}</span></div>
          <input className="atlas-country-search" type="search" value={countrySearch} onChange={(event) => setCountrySearch(event.target.value)} placeholder={fa ? "جست‌وجوی کشور..." : "Search countries..."} aria-label={fa ? "جست‌وجوی کشور" : "Search countries"} />
          <div className="atlas-country-list">
            {searchedCountries.length ? searchedCountries.map(([name, count], index) => <button type="button" className={country === name ? "atlas-country active" : "atlas-country"} key={name} aria-pressed={country === name} onClick={() => focusCountry(name)}><span className="atlas-country-rank">{String(index+1).padStart(2,"0")}</span><span className="atlas-country-name">{name}</span><b>{number.format(count)}</b></button>) : <p className="atlas-no-data">{fa ? "کشوری با این نام در داده‌های فعلی پیدا نشد." : "No country matches the current search."}</p>}
          </div>
          {country !== "all" && <section className="atlas-country-profile" aria-live="polite">
            <div className="atlas-country-profile-head"><span>{fa ? "نمای کشور انتخاب‌شده" : "SELECTED COUNTRY"}</span><button type="button" onClick={() => { setCountry("all"); setMapZoom(1); setMapPan({x:0,y:0}); setSelected(null); }}>{fa ? "پاک‌کردن ×" : "Clear ×"}</button></div>
            <h3>{country}</h3>
            <div className="atlas-country-metrics">
              <div><b>{number.format(selectedCountryStats.facilities)}</b><small>{fa ? "نام مرکز یکتا" : "Named facilities"}</small></div>
              <div><b>{number.format(selectedCountryStats.studies)}</b><small>{fa ? "مطالعه" : "Studies"}</small></div>
              <div><b>{number.format(selectedCountryStats.cities)}</b><small>{fa ? "شهر" : "Cities"}</small></div>
              <div><b>{number.format(selectedCountryStats.recruiting)}</b><small>{fa ? "در حال جذب" : "Recruiting"}</small></div>
            </div>
            <p>{fa ? "این آمار از محل‌های دارای مختصات در رکوردهای بازیابی‌شده استخراج شده است؛ تعداد مراکز، معادل تعداد مؤسسات تأییدشده نیست." : "Counts reflect geocoded locations in retrieved records; they do not represent independently verified institutions."}</p>
          </section>}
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
