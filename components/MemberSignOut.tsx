"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function MemberSignOut({ lang }: { lang: "fa" | "en" }) {
  const [busy,setBusy] = useState(false);
  const router=useRouter();
  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/sso/logout", { method: "POST", cache: "no-store" });
      try { await authClient.signOut(); } catch { /* Local Neon Auth may be unconfigured for SSO-only members. */ }
      router.replace(`/${lang}/auth`);
      router.refresh();
    } catch {
      setBusy(false);
    }
  }
  return <button type="button" className="member-auth-signout" onClick={signOut} disabled={busy}>
    {busy ? (lang==="fa" ? "..." : "…") : (lang==="fa" ? "خروج از حساب" : "Sign out")}
  </button>;
}
