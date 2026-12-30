"use client";
import { useEffect, useState } from "react";

export default function OrcidLinkButton({ fa }: { fa: boolean }) {
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("orcid");
    if (value) {
      setStatus(value);
      url.searchParams.delete("orcid");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }, []);
  const messages: Record<string,string> = fa ? {
    linked: "شناسه ORCID با موفقیت به حساب شما متصل شد.",
    already_linked: "این شناسه ORCID به حساب دیگری متصل است.",
    state_error: "درخواست اتصال معتبر یا منقضی شده است؛ دوباره تلاش کنید.",
    cancelled: "اتصال ORCID لغو شد.",
    session_expired: "نشست شما پایان یافته است؛ دوباره وارد شوید.",
    not_configured: "اتصال ORCID هنوز در این محیط پیکربندی نشده است.",
    exchange_failed: "تأیید هویت از ORCID ناموفق بود.",
    invalid_identity: "شناسه دریافتی از ORCID معتبر نیست.",
    unavailable: "فعلاً اتصال ORCID در دسترس نیست."
  } : {
    linked: "Your ORCID iD was successfully linked.",
    already_linked: "This ORCID iD is already linked to another account.",
    state_error: "The ORCID request expired or could not be verified. Try again.",
    cancelled: "ORCID linking was cancelled.",
    session_expired: "Your session expired. Please sign in again.",
    not_configured: "ORCID linking is not configured for this deployment.",
    exchange_failed: "ORCID identity verification failed.",
    invalid_identity: "ORCID returned an invalid identifier.",
    unavailable: "ORCID linking is temporarily unavailable."
  };
  return <div className="member-profile-link">
    <a className="member-auth-google" href="/api/auth/orcid">{fa ? "اتصال شناسه پژوهشگری ORCID" : "Connect ORCID iD"}</a>
    <p className="member-auth-foot">{fa ? "با اتصال ORCID، هویت پژوهشی تأییدشده شما به حساب PCELL پیوند می‌خورد." : "Link your verified researcher identity to your PCELL member account."}</p>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
  </div>;
}
