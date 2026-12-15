"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function MemberAuthPanel({ lang }: { lang: "fa" | "en" }) {
  const fa = lang === "fa";
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
        if (result.error) throw new Error(result.error.message || "Sign-up failed.");
        setMessage(fa
          ? "درخواست ثبت‌نام ثبت شد. کد تأیید به ایمیل شما ارسال می‌شود؛ پس از تأیید، وارد شوید."
          : "Your account request was received. Check your email for the verification code, then sign in.");
        setMode("signin");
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
    <div className="member-auth-tabs">
      <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => {setMode("signin");setMessage("");setError("");}}>{fa ? "ورود" : "Sign in"}</button>
      <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setMessage("");setError("");}}>{fa ? "ایجاد حساب" : "Create account"}</button>
    </div>
    <h1>{mode === "signup" ? (fa ? "به جامعه علمی PCELL بپیوندید" : "Join the PCELL scientific community") : (fa ? "ورود به حساب علمی" : "Sign in to your scientific account")}</h1>
    <p className="member-auth-intro">{fa ? "برای ساخت پروفایل پژوهشی و دسترسی تدریجی به ارتباطات علمی، ابتدا حساب امن خود را ایجاد کنید." : "Create a secure account to build your researcher profile and access PCELL collaboration features as they roll out."}</p>
    <form onSubmit={submit}>
      {mode === "signup" && <label>{fa ? "نام کامل" : "Full name"}<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></label>}
      <label>{fa ? "ایمیل" : "Email"}<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>{fa ? "رمز عبور" : "Password"}<input required type="password" minLength={8} maxLength={128} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="member-auth-submit" type="submit" disabled={busy}>{busy ? (fa ? "لطفاً صبر کنید..." : "Please wait...") : mode === "signup" ? (fa ? "ایجاد حساب و ارسال کد تأیید" : "Create account & send verification") : (fa ? "ورود امن" : "Secure sign in")}</button>
    </form>
    {process.env.NEXT_PUBLIC_PCELL_GOOGLE_AUTH_ENABLED === "true" && <button className="member-auth-google" type="button" onClick={googleSignIn} disabled={busy}>{fa ? "ادامه با Google" : "Continue with Google"}</button>}
    {message && <p className="member-auth-message" role="status">{message}</p>}
    {error && <p className="member-auth-error" role="alert">{error}</p>}
    <p className="member-auth-foot">{fa ? "تأیید ایمیل برای فعال‌شدن حساب الزامی است. هرگز اطلاعات ورود خود را با دیگران به اشتراک نگذارید." : "Email verification is required. Never share your sign-in credentials."}</p>
  </section>;
}
