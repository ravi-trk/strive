import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { istNow, pretty } from '@/lib/dates';
import { loginUrl, tapUrl } from '@/lib/auth';
import { sendEmail } from '@/lib/send';

// "Send me a test email" from Settings. Proves the whole pipeline:
// provider key works, mail arrives, magic links log habits with no login.
export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const now = istNow(Date.now());
  const base = process.env.APP_URL || `https://${req.headers.get('host')}`;
  const BTN =
    'display:block;text-align:center;background:#6d5ef2;color:#ffffff;text-decoration:none;' +
    'padding:16px 24px;border-radius:14px;font-size:17px;font-weight:600;margin:10px 0;';

  try {
    await sendEmail({
      subject: `STRIVE test — ${pretty(now.date)}`,
      html: `<!doctype html><html><body style="margin:0;padding:0;background:#0f1117;">
<div style="max-width:480px;margin:0 auto;padding:28px 20px;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:#e8eaf2;">
<p style="letter-spacing:3px;font-size:12px;color:#6d5ef2;font-weight:700;margin:0 0 14px;">STRIVE</p>
<h1 style="font-size:21px;margin:0 0 14px;color:#ffffff;">It works.</h1>
<p>This is your test email. The buttons below are real one-tap links — tapping one
logs that habit for today (${now.date}) with no login. Try it, then check the Today screen.</p>
<a href="${tapUrl(base, 'read', now.date)}" style="${BTN}">✓ Read today</a>
<a href="${tapUrl(base, 'plan', now.date)}" style="${BTN}">✓ Planned today</a>
<p style="color:#8b8fa3;font-size:13px;margin-top:28px;">
<a href="${loginUrl(base)}" style="color:#8b8fa3;">Open STRIVE</a> · Scores are data, not judgment.</p>
</div></body></html>`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'send failed' },
      { status: 500 }
    );
  }
}
