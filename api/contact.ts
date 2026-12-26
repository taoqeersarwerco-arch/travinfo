// Vercel Serverless Function: POST /api/contact
// Sends /contact/ desk inquiries via Resend without leaking credentials or exposing third-party form webhooks.

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
  const topic = String(body.topic || 'General Travel Inquiry').trim().slice(0, 100);
  const message = String(body.message || '').trim().slice(0, 4000);
  const consent = Boolean(body.consent);
  const website = String(body.website || '').trim(); // honeypot

  if (website) {
    return res.status(200).json({ ok: true, message: 'Message received.' });
  }

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || !consent) {
    return res.status(400).json({
      error: 'Please enter your name, a valid email, a message (10+ characters), and check consent.',
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  const to = process.env.CONTACT_TO || 'support@travinfo.fun';

  if (!apiKey || !from) {
    return res.status(503).json({
      error: 'Direct form delivery is not configured yet. Opening your email client or write to support@travinfo.fun.',
      code: 'NOT_CONFIGURED',
    });
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `[Travinfo] ${topic} — ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error('Resend contact error:', resp.status, errText);
      return res.status(502).json({ error: 'Could not send message right now. Email support@travinfo.fun directly.' });
    }

    return res.status(200).json({
      ok: true,
      message: 'Message sent! The Travinfo Field Desk aims to reply within 24 business hours.',
    });
  } catch (err) {
    console.error('Contact handler failure:', err);
    return res.status(500).json({ error: 'Unexpected server error. Email support@travinfo.fun directly.' });
  }
}

function safeJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
