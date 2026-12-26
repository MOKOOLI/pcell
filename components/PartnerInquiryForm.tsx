"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function PartnerInquiryForm({ fa }: { fa: boolean }) {
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = [
      [fa ? "مرکز / سازمان" : "Centre / organisation", form.get("organisation")],
      [fa ? "کشور" : "Country", form.get("country")],
      [fa ? "نام و سمت مخاطب" : "Contact name and role", form.get("contact")],
      [fa ? "ایمیل سازمانی" : "Work email", form.get("email")],
      [fa ? "نوع همکاری" : "Collaboration interest", form.get("interest")],
      [fa ? "توانمندی‌ها و توضیحات" : "Capabilities and overview", form.get("capabilities")],
      [fa ? "وب‌سایت یا پروفایل عمومی" : "Website or public profile", form.get("website")],
    ];
    const body = fields.map(([label, value]) => `${label}: ${String(value || "").trim() || "—"}`).join("\n");
    const subject = fa ? "درخواست همکاری سازمانی با PCELL" : "PCELL institutional collaboration enquiry";
    window.location.href = `mailto:Gcelltherapy@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
  }

  return (
    <form className="partner-form" onSubmit={submit}>
      <label>{fa ? "نام مرکز یا سازمان *" : "Centre or organisation name *"}<input name="organisation" required maxLength={180} /></label>
      <div className="partner-form-grid">
        <label>{fa ? "کشور *" : "Country *"}<input name="country" required maxLength={100} /></label>
        <label>{fa ? "نام و سمت نماینده *" : "Representative and role *"}<input name="contact" required maxLength={160} /></label>
      </div>
      <label>{fa ? "ایمیل سازمانی *" : "Work email *"}<input name="email" type="email" required maxLength={180} /></label>
      <label>{fa ? "زمینه علاقه‌مندی به همکاری *" : "Collaboration interest *"}
        <select name="interest" required defaultValue="">
          <option value="" disabled>{fa ? "انتخاب کنید" : "Select an area"}</option>
          <option value={fa ? "پژوهش مشترک" : "Joint research"}>{fa ? "پژوهش مشترک" : "Joint research"}</option>
          <option value={fa ? "معرفی ظرفیت و خدمات مرکز" : "Centre capabilities and services"}>{fa ? "معرفی ظرفیت و خدمات مرکز" : "Centre capabilities and services"}</option>
          <option value={fa ? "تبادل دانش و آموزش" : "Scientific exchange and training"}>{fa ? "تبادل دانش و آموزش" : "Scientific exchange and training"}</option>
          <option value={fa ? "توسعه بالینی و کارآزمایی" : "Clinical development and trials"}>{fa ? "توسعه بالینی و کارآزمایی" : "Clinical development and trials"}</option>
          <option value={fa ? "تولید، GMP و CMC" : "Manufacturing, GMP and CMC"}>{fa ? "تولید، GMP و CMC" : "Manufacturing, GMP and CMC"}</option>
          <option value={fa ? "همکاری صنعتی و فناوری" : "Industry and technology partnership"}>{fa ? "همکاری صنعتی و فناوری" : "Industry and technology partnership"}</option>
          <option value={fa ? "سایر موارد" : "Other"}>{fa ? "سایر موارد" : "Other"}</option>
        </select>
      </label>
      <label>{fa ? "حوزه‌های تخصصی و توانمندی‌های قابل معرفی *" : "Expertise and capabilities to showcase *"}
        <textarea name="capabilities" required rows={5} maxLength={3000} placeholder={fa ? "برای مثال: CAR-T، سلول‌های بنیادی، ژن‌درمانی، GMP، آزمایش‌های potency، کارآزمایی بالینی..." : "For example: CAR-T, stem cells, gene therapy, GMP, potency assays, clinical trials..."} />
      </label>
      <label>{fa ? "وب‌سایت یا لینک پروفایل عمومی (اختیاری)" : "Website or public profile (optional)"}<input name="website" type="url" maxLength={500} placeholder="https://" /></label>
      <p className="partner-form-note">{fa ? "با انتخاب دکمه، برنامه ایمیل دستگاه شما باز می‌شود و پیش‌نویس پیام ساخته خواهد شد. هیچ اطلاعاتی در این فرم روی سرور PCELL ذخیره نمی‌شود؛ ارسال ایمیل با تأیید خود شما انجام می‌شود." : "Selecting the button opens your email app with a prepared draft. This form does not store information on PCELL servers; the email is sent only if you choose to send it."}</p>
      <button type="submit" className="partner-submit">{fa ? "آماده‌سازی درخواست همکاری ↗" : "Prepare collaboration enquiry ↗"}</button>
      {submitted && <p className="partner-form-note" role="status">{fa ? "اگر برنامه ایمیل باز نشد، مستقیماً به Gcelltherapy@gmail.com پیام دهید." : "If your email app did not open, contact Gcelltherapy@gmail.com directly."}</p>}
    </form>
  );
}
