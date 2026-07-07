// Actually sending mail. Two free options, picked by env:
//   EMAIL_PROVIDER=resend (default) — Resend API, free tier, no card.
//   EMAIL_PROVIDER=smtp           — Gmail SMTP with an app password.

import type { EmailContent } from './emails';

export async function sendEmail(content: EmailContent): Promise<void> {
  const to = process.env.EMAIL_TO;
  if (!to) throw new Error('EMAIL_TO is not set');
  const provider = process.env.EMAIL_PROVIDER || 'resend';

  if (provider === 'smtp') {
    const nodemailer = await import('nodemailer');
    const transport = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transport.sendMail({
      from: `STRIVE <${process.env.SMTP_USER}>`,
      to,
      subject: content.subject,
      html: content.html,
    });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not set');
  const from = process.env.EMAIL_FROM || 'STRIVE <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject: content.subject, html: content.html }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend send failed (${res.status}): ${text}`);
  }
}
