import Link from "next/link";
import { notFound } from "next/navigation";
import { langs, type Lang } from "@/lib/i18n";

export function generateStaticParams() { return langs.map(lang => ({ lang })); }
export default async function Developers({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!langs.includes(lang as Lang)) notFound();
  const fa = lang === "fa";
  const base = "https://pcell-app.vercel.app/api/v1";
  const resources = ["companies", "clinical-trials", "patents", "funding", "events", "news", "therapies"];
  const code = `curl -H "Authorization: Bearer pcell_YOUR_API_KEY" \\\n  "${base}/clinical-trials?q=CAR-T&limit=25"`;
  return <main dir={fa ? "rtl" : "ltr"} style={{minHeight:"100vh",background:"#07131d",color:"#e8f4f4",padding:"clamp(24px,5vw,72px)",fontFamily:"inherit"}}>
    <div style={{maxWidth:1120,margin:"0 auto"}}>
      <Link href={`/${lang}`} style={{color:"#75d9cf",textDecoration:"none"}}>← {fa ? "بازگشت به PCELL" : "Back to PCELL"}</Link>
      <p style={{color:"#67d5c5",letterSpacing:".18em",fontSize:12,marginTop:42}}>PCELL / DEVELOPER PLATFORM</p>
      <h1 style={{fontSize:"clamp(38px,7vw,72px)",lineHeight:1.04,maxWidth:850,margin:"18px 0"}}>{fa ? "هوشمندی سلول‌درمانی، از طریق API" : "Cell therapy intelligence, built for developers."}</h1>
      <p style={{color:"#a9bec5",fontSize:18,lineHeight:1.8,maxWidth:760}}>{fa ? "دسترسی برنامه‌نویسی‌شده و فقط‌خواندنی به داده‌های ایندکس‌شده PCELL؛ همراه با صفحه‌بندی، محدودیت مصرف و حفظ پیوند منبع." : "Programmatic, read-only access to PCELL's indexed intelligence—with pagination, usage quotas and source provenance."}</p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"28px 0 52px"}}>
        <a href="/api/v1/openapi" style={{background:"#75d9cf",color:"#06151b",padding:"13px 20px",borderRadius:9,fontWeight:700,textDecoration:"none"}}>{fa ? "مشاهده OpenAPI" : "OpenAPI specification"} ↗</a>
        <a href="mailto:fatemengh79@gmail.com?subject=PCELL%20Developer%20API%20Access" style={{border:"1px solid #31515c",color:"#d5e7e8",padding:"13px 20px",borderRadius:9,textDecoration:"none"}}>{fa ? "درخواست دسترسی API" : "Request API access"} ↗</a>
      </div>
      <section style={{border:"1px solid #23414b",background:"#0b1c27",borderRadius:18,padding:24,marginBottom:28}}>
        <h2 style={{fontSize:24,marginTop:0}}>{fa ? "منابع قابل دسترس" : "Available resources"}</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
          {resources.map(r=><div key={r} style={{padding:15,borderRadius:10,background:"#102632",border:"1px solid #1d3b46"}}><code style={{color:"#82e3d7"}}>/${r}</code><p style={{color:"#9db6bf",fontSize:13,marginBottom:0}}>{fa ? "داده‌های منتشرشده و منبع‌دار" : "Published, source-linked records"}</p></div>)}
        </div>
      </section>
      <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:16,marginBottom:28}}>
        <div style={{padding:22,border:"1px solid #23414b",borderRadius:16}}><h3>{fa ? "Developer" : "Developer"}</h3><strong style={{fontSize:30,color:"#80e1d5"}}>1,000</strong><p style={{color:"#a9bec5"}}>{fa ? "درخواست روزانه · مناسب توسعه و آزمایش" : "requests/day · integration and testing"}</p></div>
        <div style={{padding:22,border:"1px solid #23414b",borderRadius:16}}><h3>{fa ? "Professional" : "Professional"}</h3><strong style={{fontSize:30,color:"#80e1d5"}}>10,000</strong><p style={{color:"#a9bec5"}}>{fa ? "درخواست روزانه · دسترسی با تأیید" : "requests/day · approved access"}</p></div>
        <div style={{padding:22,border:"1px solid #23414b",borderRadius:16}}><h3>Enterprise</h3><strong style={{fontSize:24,color:"#80e1d5"}}>{fa ? "توافقی" : "Custom"}</strong><p style={{color:"#a9bec5"}}>{fa ? "محدودیت و دامنه دسترسی بر اساس قرارداد" : "Custom limits and scopes by agreement"}</p></div>
      </section>
      <section style={{border:"1px solid #23414b",background:"#0b1c27",borderRadius:18,padding:24}}>
        <h2 style={{marginTop:0}}>{fa ? "شروع سریع" : "Quick start"}</h2>
        <p style={{color:"#a9bec5"}}>{fa ? "کلید API را از تیم PCELL دریافت کنید و در هدر Authorization بفرستید." : "Request a key from the PCELL team and send it in the Authorization header."}</p>
        <pre style={{whiteSpace:"pre-wrap",overflowX:"auto",background:"#041018",padding:18,borderRadius:10,color:"#9be8d9",fontSize:13,lineHeight:1.7}}>{code}</pre>
        <p style={{color:"#a9bec5",fontSize:13}}>{fa ? "پاسخ شامل data، pagination و meta است. پارامترهای limit (حداکثر ۱۰۰)، offset، q، phase و company پشتیبانی می‌شوند." : "Responses include data, pagination and meta. Supported parameters: limit (max 100), offset, q, phase and company."}</p>
      </section>
      <section style={{marginTop:28,color:"#91aab3",fontSize:13,lineHeight:1.8}}>
        <b style={{color:"#d4e5e8"}}>{fa ? "ملاحظات داده و دسترسی" : "Data and access notes"}</b>
        <p>{fa ? "API در این مرحله فقط‌خواندنی است. رکوردها داده‌های عمومی گردآوری‌شده در PCELL هستند؛ لینک و سطح اطمینان منبع در صورت وجود حفظ می‌شود. مجوز بازنشر هر منبع ثالث باید پیش از استفاده تجاری جداگانه بررسی شود. صورتحساب و پرداخت آنلاین هنوز فعال نیست." : "The API is read-only. Records are public-source data indexed by PCELL; source links and confidence are retained when available. Third-party redistribution terms must be reviewed before commercial reuse. Online billing is not enabled in this release."}</p>
        <p>{fa ? "کلیدها به‌صورت هش‌شده ذخیره می‌شوند، فقط هنگام ایجاد یک‌بار نمایش داده می‌شوند و امکان ابطال دارند. این صفحه مستندات عمومی است و به‌تنهایی به معنی فعال بودن کلید یا اجرای مهاجرت پایگاه داده نیست." : "Keys are stored as hashes, shown only once at creation and revocable. This is public documentation; it does not mean a key has been issued or the database migration has been applied."}</p>
      </section>
    </div>
  </main>;
}
