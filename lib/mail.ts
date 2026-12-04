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
    // Sender comes from MAIL_FROM (or the SMTP account itself); replies go to the support address.
    const from = process.env.MAIL_FROM || decodeURIComponent(new URL(url).username) || undefined;
    const replyTo = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || undefined;
    await transport.sendMail({ from, replyTo, to, subject, text });
    return true;
  } catch (e) {
    console.error("sendMail failed", e);
    return false;
  }
}

export { siteUrl } from "@/lib/site";

export const mailEnabled = () => !!process.env.SMTP_URL;
