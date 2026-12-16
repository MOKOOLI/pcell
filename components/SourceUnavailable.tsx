import Link from "next/link";

export default function SourceUnavailable({
  lang,
  source,
  backHref,
  retryHref,
}: {
  lang: string;
  source: string;
  backHref: string;
  retryHref: string;
}) {
  const fa = lang === "fa";

  return (
    <main
      dir={fa ? "rtl" : "ltr"}
      lang={lang}
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#07131f",
        color: "#e8f3f5",
        fontFamily: "inherit",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 680,
          padding: "clamp(22px, 5vw, 40px)",
          border: "1px solid #294656",
          borderRadius: 18,
          background: "#0c1d2b",
        }}
      >
        <p style={{ color: "#69ddc6", letterSpacing: ".12em", fontSize: 12 }}>
          PCELL / SOURCE STATUS
        </p>
        <h1 style={{ fontSize: "clamp(25px, 5vw, 36px)", margin: "12px 0" }}>
          {fa ? "منبع داده موقتاً در دسترس نیست" : "Source temporarily unavailable"}
        </h1>
        <p style={{ color: "#c5d7de", lineHeight: 2 }}>
          {fa
            ? `در حال حاضر ارتباط با ${source} برقرار نشد. این وضعیت به معنی نبود رکورد یا صفر بودن داده‌ها نیست. لطفاً بعداً دوباره تلاش کنید.`
            : `PCELL could not retrieve data from ${source} right now. This does not mean that the record is missing or that the result count is zero. Please try again later.`}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
          <Link
            href={retryHref}
            style={{
              display: "inline-block",
              padding: "11px 16px",
              borderRadius: 10,
              background: "#69ddc6",
              color: "#07131f",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            {fa ? "تلاش دوباره" : "Try again"}
          </Link>
          <Link
            href={backHref}
            style={{
              display: "inline-block",
              padding: "11px 16px",
              borderRadius: 10,
              border: "1px solid #456274",
              color: "#c5d7de",
              textDecoration: "none",
            }}
          >
            {fa ? "بازگشت به PCELL" : "Back to PCELL"}
          </Link>
        </div>
      </section>
    </main>
  );
}
