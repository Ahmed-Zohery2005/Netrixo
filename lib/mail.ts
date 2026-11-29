import "server-only";

/**
 * Sends a transactional e-mail when SMTP_URL is configured
 * (e.g. smtps://user:pass@smtp.example.com:465). Without it, mail is skipped
 * and the in-site notification is the only channel.
 */
export async function sendMail(to: string, subject: string, text: string) {
  const url = process.env.SMTP_URL;
  if (!url || !to) return false;
  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport(url);
    await transport.sendMail({ from: process.env.MAIL_FROM || "Netrixo <no-reply@netrixo.com>", to, subject, text });
    return true;
  } catch (e) {
    console.error("sendMail failed", e);
    return false;
  }
}

export function siteUrl(path = "") {
  const base = process.env.NEXTAUTH_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return base.replace(/\/$/, "") + path;
}

export const mailEnabled = () => !!process.env.SMTP_URL;
