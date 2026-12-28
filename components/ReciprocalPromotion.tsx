"use client";

import { useEffect, useState } from "react";

type Lang = "fa" | "en";

type CampaignStatus = {
  active?: boolean;
  startsInMs?: number | null;
  remainingMs?: number | null;
};

export default function ReciprocalPromotion({ lang }: { lang: Lang }) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const refresh = async () => {
      if (timer) clearTimeout(timer);
      try {
        const response = await fetch("/api/cross-promotion", { cache: "no-store" });
        if (!response.ok) throw new Error("Campaign status unavailable");
        const status = (await response.json()) as CampaignStatus;
        if (disposed) return;

        setVisible(status.active === true);
        const nextBoundary = status.active ? status.remainingMs : status.startsInMs;
        if (typeof nextBoundary === "number" && nextBoundary > 0) {
          timer = setTimeout(refresh, nextBoundary + 250);
        }
      } catch {
        if (!disposed) {
          setVisible(false);
          timer = setTimeout(refresh, 60_000);
        }
      }
    };

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (!visible || dismissed) return null;

  const fa = lang === "fa";
  const styles = {
    shell: {
      direction: fa ? "rtl" as const : "ltr" as const,
      width: "min(1240px, calc(100% - 32px))",
      margin: "14px auto",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      flexWrap: "wrap" as const,
      border: "1px solid rgba(45, 212, 191, .24)",
      borderRadius: "18px",
      background: "linear-gradient(115deg, #0b1d2a 0%, #123d49 58%, #174d50 100%)",
      color: "#ecfeff",
      boxShadow: "0 12px 34px rgba(3, 22, 35, .12)",
    },
    copy: { flex: "1 1 280px", minWidth: 0 },
    eyebrow: { display: "block", color: "#8ceee1", fontSize: "11px", fontWeight: 800, letterSpacing: ".08em", marginBottom: "4px" },
    heading: { display: "block", color: "#fff", fontSize: "clamp(15px, 2vw, 19px)", fontWeight: 850, lineHeight: 1.5 },
    description: { display: "block", color: "#c5dce5", fontSize: "13px", lineHeight: 1.8, marginTop: "3px" },
    actions: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" as const },
    link: { display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "42px", padding: "0 17px", borderRadius: "999px", background: "#8ceee1", color: "#082a30", fontSize: "13px", fontWeight: 850, textDecoration: "none", whiteSpace: "nowrap" as const },
    close: { border: 0, background: "transparent", color: "#c5dce5", fontSize: "22px", cursor: "pointer", padding: "4px 8px" },
  };

  return (
    <aside role="region" aria-label={fa ? "معرفی ویژه GCellTherapy" : "Featured GCellTherapy introduction"} style={styles.shell}>
      <div style={styles.copy}>
        <span style={styles.eyebrow}>{fa ? "معرفی متقابل · کمپین ۴۸ ساعته" : "RECIPROCAL SPOTLIGHT · 48 HOURS"}</span>
        <strong style={styles.heading}>{fa ? "GCellTherapy | هوشمندی جهانی سلول‌درمانی و ژن‌درمانی" : "GCellTherapy | Global Cell & Gene Therapy Intelligence"}</strong>
        <span style={styles.description}>{fa ? "پژوهش، شواهد بالینی، کارآزمایی‌ها و تحولات صنعت سلول و ژن‌درمانی را در یک فضای تخصصی دنبال کنید." : "Explore research evidence, clinical trials and industry developments across cell and gene therapy."}</span>
      </div>
      <div style={styles.actions}>
        <a href="https://gcelltherapy.ir/fa" target="_blank" rel="noopener noreferrer" style={styles.link}>{fa ? "ورود به GCellTherapy ↗" : "Explore GCellTherapy ↗"}</a>
        <button type="button" aria-label={fa ? "بستن آگهی" : "Dismiss promotion"} onClick={() => setDismissed(true)} style={styles.close}>×</button>
      </div>
    </aside>
  );
}
