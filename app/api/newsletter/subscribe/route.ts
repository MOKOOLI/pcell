import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { readLimitedJsonBody } from "@/lib/read-limited-request-body.mjs";
import { hashPublicSubmissionRequester } from "@/lib/public-submission-rate-limit.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const CONSENT_VERSION = "2026-12-09-v1";
const ALLOWED_INTERESTS = new Set(["CAR-T", "TCR-T", "TIL", "NK", "MSC", "iPSC", "HSC", "Treg", "Manufacturing", "Clinical trials", "Regulatory"]);

function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }
function keyed(value: string, secret: string) { return createHmac("sha256", secret).update(value).digest("hex"); }
function validOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin || !configured) return false;
  try { return new URL(origin).origin === new URL(configured).origin; } catch { return false; }
}

export async function POST(req: NextRequest) {
  if (!validOrigin(req)) return NextResponse.json({ message: "If the address can be subscribed, confirmation instructions will be sent." }, { status: 202 });
  const secret = process.env.NEWSLETTER_TOKEN_SECRET;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM_EMAIL;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!secret || secret.length < 32 || !apiKey || !from || !site || !process.env.DATABASE_URL) {
    return NextResponse.json({ message: "Newsletter registration is not active yet. Please try again later." }, { status: 503 });
  }

  let body: { email?: unknown; interests?: unknown; consent?: unknown; lang?: unknown };
  try { body = await readLimitedJsonBody(req, 8192); } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "REQUEST_TOO_LARGE") return NextResponse.json({ message: "Request too large." }, { status: 413 });
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const lang = body.lang === "fa" ? "fa" : "en";
  const interests = Array.isArray(body.interests)
    ? [...new Set(body.interests.filter((item): item is string => typeof item === "string" && ALLOWED_INTERESTS.has(item)))]
    : [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254 || body.consent !== true) {
    return NextResponse.json({ message: "Please enter a valid email and explicitly accept the consent statement." }, { status: 400 });
  }

  const sql = neon(process.env.DATABASE_URL);
  const emailKey = keyed("email:" + email, secret);
  const requesterHash = hashPublicSubmissionRequester(req, secret);
  const ipKey = keyed("ip:" + requesterHash, secret);
  try {
    await sql`DELETE FROM newsletter_rate_limits WHERE window_start < now() - interval '48 hours'`;
    const ipLimits = await sql`
      INSERT INTO newsletter_rate_limits (bucket_key, window_start, hits)
      VALUES (${ipKey}, date_trunc('hour', now()), 1)
      ON CONFLICT (bucket_key) DO UPDATE SET
        hits = CASE WHEN newsletter_rate_limits.window_start < date_trunc('hour', now()) THEN 1 ELSE newsletter_rate_limits.hits + 1 END,
        window_start = CASE WHEN newsletter_rate_limits.window_start < date_trunc('hour', now()) THEN date_trunc('hour', now()) ELSE newsletter_rate_limits.window_start END
      RETURNING hits
    `;
    const emailLimits = await sql`
      INSERT INTO newsletter_rate_limits (bucket_key, window_start, hits)
      VALUES (${emailKey}, date_trunc('hour', now()), 1)
      ON CONFLICT (bucket_key) DO UPDATE SET
        hits = CASE WHEN newsletter_rate_limits.window_start < date_trunc('hour', now()) THEN 1 ELSE newsletter_rate_limits.hits + 1 END,
        window_start = CASE WHEN newsletter_rate_limits.window_start < date_trunc('hour', now()) THEN date_trunc('hour', now()) ELSE newsletter_rate_limits.window_start END
      RETURNING hits
    `;
    if (Number(ipLimits[0]?.hits) > 10 || Number(emailLimits[0]?.hits) > 4) {
      return NextResponse.json({ message: "If the address can be subscribed, confirmation instructions will be sent." }, { status: 202 });
    }

    const confirmationToken = randomBytes(32).toString("base64url");
    const unsubscribeToken = randomBytes(32).toString("base64url");
    const rows = await sql`
      INSERT INTO newsletter_subscribers (
        email, email_normalized, status, interests, consent_text_version, consent_at,
        confirmation_token_hash, confirmation_expires_at, unsubscribe_token_hash, source_path
      ) VALUES (
        ${email}, ${email}, 'pending', ${interests}, ${CONSENT_VERSION}, now(),
        ${digest(confirmationToken)}, now() + interval '24 hours', ${digest(unsubscribeToken)}, ${"/" + lang + "/newsletter"}
      )
      ON CONFLICT (email_normalized) DO UPDATE SET
        email = EXCLUDED.email, status = 'pending', interests = EXCLUDED.interests,
        consent_text_version = EXCLUDED.consent_text_version, consent_at = now(),
        confirmed_at = NULL, unsubscribed_at = NULL,
        confirmation_token_hash = EXCLUDED.confirmation_token_hash,
        confirmation_expires_at = EXCLUDED.confirmation_expires_at,
        unsubscribe_token_hash = EXCLUDED.unsubscribe_token_hash,
        source_path = EXCLUDED.source_path, updated_at = now()
      WHERE newsletter_subscribers.status <> 'active'
      RETURNING id
    `;
    if (!rows.length) {
      return NextResponse.json({ message: "If the address can be subscribed, confirmation instructions will be sent." }, { status: 202 });
    }

    const confirmUrl = new URL("/api/newsletter/confirm", site);
    confirmUrl.searchParams.set("token", confirmationToken);
    confirmUrl.searchParams.set("lang", lang);
    const unsubscribeUrl = new URL("/" + lang + "/newsletter/unsubscribe", site);
    unsubscribeUrl.searchParams.set("token", unsubscribeToken);
    const subject = lang === "fa" ? "تأیید عضویت در خبرنامه PCELL" : "Confirm your PCELL newsletter subscription";
    const message = lang === "fa"
      ? `<div dir="rtl"><h2>تأیید عضویت در PCELL</h2><p>برای فعال‌سازی خبرنامه تخصصی سلول‌درمانی، عضویت خود را تأیید کنید. این لینک تا ۲۴ ساعت معتبر است.</p><p><a href="${confirmUrl.toString()}">تأیید عضویت</a></p><p>اگر شما درخواست نداده‌اید، این پیام را نادیده بگیرید.</p><hr/><p>لغو درخواست: <a href="${unsubscribeUrl.toString()}">لغو عضویت</a></p></div>`
      : `<h2>Confirm your PCELL subscription</h2><p>Confirm your opt-in to receive specialist cell therapy intelligence. This link expires in 24 hours.</p><p><a href="${confirmUrl.toString()}">Confirm subscription</a></p><p>If you did not request this, you can ignore this email.</p><hr/><p>Cancel request: <a href="${unsubscribeUrl.toString()}">unsubscribe</a></p>`;
    const delivery = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email], subject, html: message }),
      cache: "no-store",
    });
    if (!delivery.ok) {
      console.error("[PCELL] Newsletter confirmation delivery failed", delivery.status);
      return NextResponse.json({ message: "Confirmation email could not be sent. Please try again later." }, { status: 503 });
    }
    return NextResponse.json({ message: "If the address can be subscribed, confirmation instructions will be sent." }, { status: 202 });
  } catch (error) {
    console.error("[PCELL] Newsletter signup failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ message: "Newsletter service is temporarily unavailable." }, { status: 503 });
  }
}
