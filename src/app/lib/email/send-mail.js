import "server-only";
import nodemailer from "nodemailer";

const g = globalThis;

export function emailConfigured() {
  const provider = process.env.EMAIL_PROVIDER || "gmail";
  if (provider === "resend") {
    return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  }
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

function gmailTransport() {
  if (!g.__sahalakMail) {
    g.__sahalakMail = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return g.__sahalakMail;
}

export async function sendMail({ to, subject, html, text }) {
  const provider = process.env.EMAIL_PROVIDER || "gmail";
  if (provider === "resend") {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}.`);
    const result = await response.json().catch(() => ({}));
    return { id: typeof result.id === "string" ? result.id : null };
  }



const info = await gmailTransport().sendMail({
  from: `"Sahalak" <${process.env.GMAIL_USER}>`,
  to,
  subject,
  html,
  text,
});
return { id: info.messageId ?? null };
}