// Vercel Serverless Function: POST /api/subscribe
// Connects the /conditions/ Winter Brief signup to Resend Audiences without exposing API keys.

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const consent = Boolean(body.consent);
  const website = String(body.website || '').trim(); // honeypot

  // Silently accept bot submissions caught by honeypot
  if (website) {
    return res.status(200).json({ ok: true, message: 'Subscribed.' });
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!consent) {
    return res.status(400).json({ error: 'Explicit consent is required to subscribe.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;

  if (!apiKey || !audienceId) {
    return res.status(503).json({
      error: 'Newsletter delivery is not configured yet. Add RESEND_API_KEY and RESEND_AUDIENCE_ID in Vercel Environment Variables.',
      code: 'NOT_CONFIGURED',
    });
  }

  try {
    const resp = await fetch(`https://api.resend.com/audiences/${encodeURIComponent(audienceId)}/contacts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        unsubscribed: false,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error('Resend subscribe error:', resp.status, errText);
      return res.status(502).json({ error: 'Could not save subscription right now. Please try again later.' });
    }

    return res.status(200).json({
      ok: true,
      message: 'Subscribed! Watch for our next seasonal Himalayan snow & course-window brief.',
    });
  } catch (err) {
    console.error('Subscribe handler failure:', err);
    return res.status(500).json({ error: 'Unexpected server error. Please try again.' });
  }
}

function safeJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
