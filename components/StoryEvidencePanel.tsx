import type { StoryEvidenceGroup } from "@/lib/intelligence";

type Props = { groups: StoryEvidenceGroup[]; available: boolean; lang: "fa" | "en" };

export default function StoryEvidencePanel({ groups, available, lang }: Props) {
  const fa = lang === "fa";
  const number = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
  const refreshedLabel = (value: string) => {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return fa ? "زمان به‌روزرسانی نامشخص" : "Refresh time unavailable";
    return new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(date);
  };
  const publicationLabel = (value: string | null) => {
    if (!value) return fa ? "تاریخ انتشار ثبت نشده" : "Publication date unavailable";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return fa ? "تاریخ انتشار نامعتبر" : "Invalid publication date";
    return new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(date);
  };
  const labels: Record<string, { fa: string; en: string }> = {
    "multi-source-unverified": { fa: "چندمنبعی؛ تأییدنشده", en: "Multi-source · unverified" },
    "single-source": { fa: "تک‌منبعی", en: "Single source" },
    unverified: { fa: "تأییدنشده", en: "Unverified" },
  };
  const tier = (value: string) => ({
    primary: fa ? "منبع رسمی" : "Primary",
    research: fa ? "پژوهشی" : "Research",
    secondary: fa ? "رسانه‌ای" : "Media",
    unknown: fa ? "سطح نامشخص" : "Unknown tier",
    aggregator: fa ? "تجمیع‌گر خبر" : "News aggregator",
    attributed: fa ? "انتساب‌شده توسط تجمیع‌گر؛ تأییدنشده" : "Aggregator-attributed · unverified",
  }[value] ?? (fa ? "سطح منبع نامشخص" : "Unclassified source tier"));

  return (
    <section className="story-evidence-panel" style={{ margin: "22px 0 28px", border: "1px solid rgba(88,224,194,.22)", borderRadius: 16, padding: 18, background: "#0c2330" }}>
      <div className="intel-section-head" style={{ marginBottom: 8 }}>
        <div>
          <p className="eyebrow">CROSS-SOURCE EVIDENCE</p>
          <h2 style={{ color: "#eaf4f5", backgroundColor: "transparent" }}>{fa ? "هم‌سنجی شواهد بین منابع" : "Cross-source evidence monitor"}</h2>
        </div>
        <span style={{ color: "#d5e4e9", backgroundColor: "transparent" }}>{fa ? "۳۰ گروه تازه‌تر" : "Latest 30 candidate groups"}</span>
      </div>
      <p style={{ color: "#91a8b5", fontSize: ".72rem", lineHeight: 1.8, margin: "0 0 14px" }}>
        {fa
          ? "خبرهای دارای عنوان مشابه در گروه‌های کاندیدا کنار هم قرار می‌گیرند. شمارش ناشرها بر اساس نام دامنه انجام می‌شود؛ متفاوت‌بودن دامنه‌ها استقلال تحریریه یا گزارش را ثابت نمی‌کند. سطح منبع (رسمی، پژوهشی یا رسانه‌ای) بر پایه قواعد دامنه و نوع منبع، یک برچسب طبقه‌بندی است و به‌معنای ارزیابی کیفیت یا تأیید محتوا نیست. انتسابی که فقط از فراداده Google News آمده باشد، شاهد مستقل شمرده نمی‌شود. این بخش ابزار مرور شواهد است، نه راستی‌آزمایی معنایی یا اثبات صحت خبر."
          : "Similar headlines are grouped as candidates. Publisher counts use distinct hostnames; separate domains do not prove independent reporting. Source tiers (primary, research, or media) are rule-based classifications of the observed domain and source type, not ratings of quality or proof of accuracy. Attribution available only through Google News metadata is not counted as independent evidence. This panel supports evidence review; it does not perform semantic fact-checking or establish that a claim is true."}
      </p>
      {!available ? (
        <p role="status" style={{ color: "#e6bd83", fontSize: ".76rem" }}>{fa ? "جدول شواهد هنوز در دسترس نیست؛ پس از اجرای Migration و Collector داده‌ها نمایش داده می‌شوند." : "The evidence table is not available yet. Groups appear after the migration and collector have run."}</p>
      ) : groups.length === 0 ? (
        <p style={{ color: "#91a8b5", fontSize: ".76rem" }}>{fa ? "هنوز گروه شواهدی ساخته نشده است. این بخش با دریافت خبرهای جدید و اجرای Collector تکمیل می‌شود." : "No evidence groups have been generated yet. This panel populates as new stories are collected and the verifier runs."}</p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {groups.map((group) => {
            const status = labels[group.verification_status] ?? labels.unverified;
            return (
              <article key={group.candidate_key} style={{ border: "1px solid rgba(153,183,197,.14)", borderRadius: 12, padding: 13, background: "rgba(4,17,27,.35)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 10, flexWrap: "wrap" }}>
                  <h3 style={{ color: "#eaf4f5", fontSize: ".82rem", lineHeight: 1.65, margin: 0, flex: "1 1 280px", backgroundColor: "transparent" }}>{group.headline}</h3>
                  <span className="story-evidence-status" style={{ border: "1px solid rgba(88,224,194,.28)", borderRadius: 18, padding: "4px 8px", color: "#aee8dc", fontSize: ".65rem", whiteSpace: "nowrap" }}>{fa ? status.fa : status.en}</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 10 }}>
                  <span style={{ color: "#dce9ed", fontSize: ".68rem" }}>{number.format(group.distinct_sources)} {fa ? "دامنه ناشر" : "publisher domains"}</span>
                  <span style={{ color: "#8199a6", fontSize: ".66rem" }}>· {fa ? "آخرین نوسازی گروه (UTC):" : "Group refreshed (UTC):"} {refreshedLabel(group.refreshed_at)}</span>
                  <span style={{ color: "#8199a6", fontSize: ".68rem" }}>· {number.format(group.evidence_count)} {fa ? "رکورد" : "records"}</span>
                  <span style={{ color: "#8199a6", fontSize: ".68rem" }}>· {fa ? "رسمی" : "Primary"}: {number.format(group.primary_count)}</span>
                  <span style={{ color: "#8199a6", fontSize: ".68rem" }}>· {fa ? "پژوهشی" : "Research"}: {number.format(group.research_count)}</span>
                  <span style={{ color: "#8199a6", fontSize: ".68rem" }}>· {fa ? "رسانه‌ای" : "Media"}: {number.format(group.secondary_count)}</span>
                </div>
                {group.conflict_flags?.length ? (
                  <div style={{ marginTop: 11, border: "1px solid rgba(238,176,100,.32)", borderRadius: 9, padding: 10, background: "rgba(105,66,24,.13)" }}>
                    <strong style={{ color: "#f0c58f", fontSize: ".7rem" }}>{fa ? "پرچم‌های نیازمند بررسی شواهد" : "Evidence review flags"} · {number.format(group.conflict_flags.length)}</strong>
                    {group.conflict_flags.map((conflict, index) => (
                      <div key={conflict.type + index} style={{ marginTop: 7, color: "#c7d4d9", fontSize: ".68rem", lineHeight: 1.65 }}>
                        {conflict.type === "possible_syndication" ? (
                          <>
                            <b>{fa ? "احتمال بازنشر یا متن مشترک" : "Possible syndication / shared copy"}</b>: {(conflict.hosts || []).join(" · ")}
                            <div style={{ color: "#91a8b5", fontSize: ".63rem" }}>{fa ? "خلاصه‌های طولانی یکسان در چند دامنه دیده شده‌اند؛ این فقط سرنخ بررسی است و منشأ مشترک را اثبات نمی‌کند." : "Identical substantial summaries appear across domains; this is a review lead, not proof of common origin."}</div>
                          </>
                        ) : conflict.type === "phrase_divergence" ? (
                          <>
                            <b>{conflict.label || (fa ? "تفاوت واژگانی احتمالی" : "Possible phrase divergence")}</b>: {conflict.source_a?.host} ({conflict.side_a}) ↔ {conflict.source_b?.host} ({conflict.side_b})
                            <div style={{ color: "#91a8b5", fontSize: ".63rem" }}>{fa ? "هشدار واژگانی؛ زمینه و متن کامل باید بررسی شود." : "Phrase-level alert; full context must be reviewed."}</div>
                          </>
                        ) : (
                          <>
                            <b>{fa ? "پرچم شواهد طبقه‌بندی‌نشده" : "Unclassified evidence flag"}</b>
                            <div style={{ color: "#91a8b5", fontSize: ".63rem" }}>{fa ? "نوع این هشدار در نسخه فعلی رابط شناخته‌شده نیست؛ برای جلوگیری از تفسیر نادرست، جزئیات آن نمایش داده نمی‌شود." : "This flag type is not recognized by the current interface, so its details are withheld to avoid an unsupported interpretation."}</div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                ) : null}
                <details style={{ marginTop: 10 }}>
                  <summary style={{ cursor: "pointer", color: "#78d8c6", fontSize: ".7rem" }}>{fa ? "مشاهده شواهد و لینک ناشرها" : "Inspect evidence and publisher links"}</summary>
                  <div style={{ display: "grid", gap: 8, marginTop: 9 }}>
                    {group.evidence.map((item, index) => (
                      <div key={item.publisher_host + ":" + index} style={{ borderTop: "1px solid rgba(153,183,197,.1)", paddingTop: 7 }}>
                        {item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "#d8e8ec", fontSize: ".72rem" }}>{item.title || item.source || item.publisher_host} ↗</a> : <span style={{ color: "#d8e8ec", fontSize: ".72rem" }}>{item.title || item.source || item.publisher_host}</span>}{item.publisher_url ? <a href={item.publisher_url} target="_blank" rel="noopener noreferrer" style={{ color: "#78d8c6", fontSize: ".65rem", marginInlineStart: 8 }}>{fa ? "وب‌سایت ناشر ↗" : "Publisher website ↗"}</a> : null}
                        <div style={{ color: "#8199a6", fontSize: ".64rem", marginTop: 3 }}>
                          {item.source ? <span>{fa ? "نام منبع:" : "Source label:"} {item.source} · </span> : null}
                          {item.publisher_host} · {tier(item.evidence_tier)} · {fa ? "تاریخ انتشار منبع (UTC):" : "Source publication date (UTC):"} {publicationLabel(item.published_at)}{item.url?.includes("news.google.com") ? (fa ? " · لینک واسط کشف خبر" : " · Google News discovery URL") : (fa ? " · نشانی رکورد منبع" : " · source record URL")}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
