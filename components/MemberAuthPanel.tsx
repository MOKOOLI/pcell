"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function MemberAuthPanel({ lang }: { lang: "fa" | "en" }) {
  const fa = lang === "fa";
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("sso");
    if (!status) return;
    const messages: Record<string, string> = fa ? {
      not_configured: "ورود یکپارچه هنوز در این محیط پیکربندی نشده است.",
      state_error: "درخواست ورود یکپارچه نامعتبر یا منقضی شده است؛ دوباره تلاش کنید.",
      token_exchange_failed: "تأیید هویت BioAIFlow ناموفق بود.",
      invalid_identity_token: "پاسخ هویت مرکزی معتبر نبود.",
      identity_unavailable: "سرویس ورود یکپارچه موقتاً در دسترس نیست.",
      success: "ورود یکپارچه با موفقیت انجام شد."
    } : {
      not_configured: "Shared sign-in is not configured for this deployment yet.",
      state_error: "The shared sign-in request expired or could not be verified. Try again.",
      token_exchange_failed: "BioAIFlow identity verification failed.",
      invalid_identity_token: "The central identity response was invalid.",
      identity_unavailable: "Shared sign-in is temporarily unavailable.",
      success: "Shared sign-in completed successfully."
    };
    if (messages[status]) setMessage(messages[status]);
    const url = new URL(window.location.href);
    url.searchParams.delete("sso");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  }, [fa]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
        if (result.error) throw new Error(result.error.message || "Sign-up failed.");
        setVerificationPending(true);
        setMessage(fa
          ? "کد تأیید به ایمیل شما ارسال شد. کد را در کادر زیر وارد کنید تا حساب فعال شود."
          : "A verification code was sent to your email. Enter it below to activate your account.");
      } else {
        const result = await authClient.signIn.email({ email: email.trim(), password, callbackURL: `/${lang}/connect` });
        if (result.error) throw new Error(result.error.message || "Sign-in failed.");
        router.push(`/${lang}/connect`);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : (fa ? "خطا در احراز هویت." : "Authentication failed."));
    } finally { setBusy(false); }
  }

  async function verifyEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
      if (result.error) throw new Error(result.error.message || "Email verification failed.");
      router.push("/" + lang + "/connect");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : (fa ? "تأیید ایمیل انجام نشد." : "Email verification failed."));
    } finally { setBusy(false); }
  }

  async function resendVerification() {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
      if (result.error) throw new Error(result.error.message || "Could not resend verification code.");
      setMessage(fa ? "کد تأیید دوباره ارسال شد." : "A new verification code was sent.");
    } catch (e) {
      setError(e instanceof Error ? e.message : (fa ? "ارسال مجدد کد انجام نشد." : "Could not resend the code."));
    } finally { setBusy(false); }
  }

  async function googleSignIn() {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: `/${lang}/connect` });
      if (result.error) throw new Error(result.error.message || "Google sign-in failed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in failed.");
      setBusy(false);
    }
  }

  return <section className="member-auth-card" dir={fa ? "rtl" : "ltr"}>
    <div className="member-auth-brand"><span className="member-auth-mark">P</span><span><b>PCELL CONNECT</b><small>{fa ? "شبکه علمی سلول‌درمانی و ژن‌درمانی" : "CELL & GENE THERAPY SCIENTIFIC NETWORK"}</small></span></div>
    {!verificationPending && <div className="member-auth-tabs">
      <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => {setMode("signin");setMessage("");setError("");}}>{fa ? "ورود" : "Sign in"}</button>
      <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setMessage("");setError("");}}>{fa ? "ایجاد حساب" : "Create account"}</button>
    </div>}
    <h1>{mode === "signup" ? (fa ? "به جامعه علمی PCELL بپیوندید" : "Join the PCELL scientific community") : (fa ? "ورود به حساب علمی" : "Sign in to your scientific account")}</h1>
    <p className="member-auth-intro">{fa ? "برای ساخت پروفایل پژوهشی و دسترسی تدریجی به ارتباطات علمی، ابتدا حساب امن خود را ایجاد کنید." : "Create a secure account to build your researcher profile and access PCELL collaboration features as they roll out."}</p>
    {verificationPending ? <form onSubmit={verifyEmail}>
      <label>{fa ? "کد تأیید ایمیل" : "Email verification code"}<input required inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={8} value={otp} onChange={e => setOtp(e.target.value)} /></label>
      <button className="member-auth-submit" type="submit" disabled={busy}>{busy ? (fa ? "در حال بررسی..." : "Verifying...") : (fa ? "تأیید ایمیل و فعال‌سازی حساب" : "Verify email & activate account")}</button>
      <button className="member-auth-google" type="button" onClick={resendVerification} disabled={busy}>{fa ? "ارسال دوباره کد" : "Resend verification code"}</button>
      <button className="member-auth-signout" type="button" onClick={() => {setVerificationPending(false);setMode("signup");setOtp("");setMessage("");setError("");}} disabled={busy}>{fa ? "ویرایش ایمیل / بازگشت" : "Change email / go back"}</button>
    </form> : <form onSubmit={submit}>
      {mode === "signup" && <label>{fa ? "نام کامل" : "Full name"}<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></label>}
      <label>{fa ? "ایمیل" : "Email"}<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>{fa ? "رمز عبور" : "Password"}<input required type="password" minLength={8} maxLength={128} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="member-auth-submit" type="submit" disabled={busy}>{busy ? (fa ? "لطفاً صبر کنید..." : "Please wait...") : mode === "signup" ? (fa ? "ایجاد حساب و ارسال کد تأیید" : "Create account & send verification") : (fa ? "ورود امن" : "Secure sign in")}</button>
    </form>}
    {!verificationPending && <div className="member-auth-providers" aria-label={fa ? "روش‌های ورود" : "Sign-in methods"}>
      <button className="member-auth-provider member-auth-google-choice" type="button"
        onClick={googleSignIn} disabled={busy || process.env.NEXT_PUBLIC_PCELL_GOOGLE_AUTH_ENABLED !== "true"}>
        <span className="member-auth-provider-icon google-g" aria-hidden="true">G</span>
        <span>{fa ? "ادامه با Google" : "Continue with Google"}</span>
        {process.env.NEXT_PUBLIC_PCELL_GOOGLE_AUTH_ENABLED !== "true" && <small>{fa ? "به‌زودی" : "Not configured"}</small>}
      </button>
      <button className="member-auth-provider member-auth-orcid-choice" type="button" disabled={busy}
        onClick={() => window.location.assign(`/api/auth/sso/start?lang=${lang}`)}>
        <span className="member-auth-provider-icon orcid-g" aria-hidden="true">iD</span>
        <span>{fa ? "ورود با هویت BioAIFlow" : "Continue with BioAIFlow"}</span>
        <small>{fa ? "ایمیل، Google یا ORCID" : "Email, Google or ORCID"}</small>
      </button>
    </div>}
    {message && <p className="member-auth-message" role="status">{message}</p>}
    {error && <p className="member-auth-error" role="alert">{error}</p>}
    <p className="member-auth-foot">{fa ? "تأیید ایمیل برای فعال‌شدن حساب الزامی است. هرگز اطلاعات ورود خود را با دیگران به اشتراک نگذارید." : "Email verification is required. Never share your sign-in credentials."}</p>
  </section>;
}
