/**
 * Cloudflare Pages Function: POST /api/contact
 * Sends real emails via Resend API without exposing recipient emails in frontend code.
 *
 * Required Cloudflare Pages Environment Variables:
 *   - RESEND_API_KEY       : Resend API key (re_...)
 *   - CONTACT_TO_EMAIL     : Recipient email(s), comma-separated (e.g. "leoloophotographer@gmail.com")
 * Optional:
 *   - CONTACT_FROM_EMAIL   : Verified sender (e.g. "Beyond Boundaries <archive@digitalarchaeology3d.com>")
 *                            Defaults to "Beyond Boundaries <onboarding@resend.dev>" if unset.
 */

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const apiKey = (env.RESEND_API_KEY || "").trim();
  const toRaw = (env.CONTACT_TO_EMAIL || "").trim();
  const fromEmail =
    (env.CONTACT_FROM_EMAIL || "").trim() ||
    "Beyond Boundaries <onboarding@resend.dev>";

  if (!apiKey || !toRaw) {
    return jsonResponse(
      {
        ok: false,
        error: "Email delivery is not configured yet on the server."
      },
      503
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const name = String(payload?.name || "").trim().slice(0, 120);
  const email = String(payload?.email || "").trim().slice(0, 180);
  const role = String(payload?.role || "Visitor").trim().slice(0, 80);
  const topic = String(payload?.topic || "General Inquiry").trim().slice(0, 120);
  const message = String(payload?.message || "").trim().slice(0, 4000);

  if (!name || !email || !message) {
    return jsonResponse(
      { ok: false, error: "Please fill in your name, email, and message." },
      400
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse(
      { ok: false, error: "Please enter a valid email address." },
      400
    );
  }

  const recipients = toRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const cleanTopic = topic.replace(/[\r\n]+/g, " ");
  const cleanName = name.replace(/[\r\n]+/g, " ");
  const subject = `[Beyond Boundaries] ${cleanTopic} — ${cleanName}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e1a16; background: #f6f3ec; padding: 24px;">
      <div style="background: #ffffff; border: 1px solid #e5ded2; border-top: 3px solid #b5823c; border-radius: 8px; padding: 24px;">
        <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #9e4b35; margin-bottom: 6px;">
          Beyond Boundaries · CUHK 3D Teaching Archive
        </div>
        <h2 style="margin: 0 0 16px; font-size: 18px; color: #1e1a16;">New Contact Message</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13.5px; margin-bottom: 18px;">
          <tr>
            <td style="padding: 6px 0; color: #6f665a; width: 110px;"><strong>From:</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(name)} (${escapeHtml(email)})</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #6f665a;"><strong>Affiliation:</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(role)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #6f665a;"><strong>Subject:</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(topic)}</td>
          </tr>
        </table>
        <div style="background: #faf8f4; border: 1px solid #e5ded2; border-radius: 6px; padding: 14px 16px; font-size: 14px; line-height: 1.7; white-space: pre-wrap;">${escapeHtml(message)}</div>
        <p style="margin: 18px 0 0; font-size: 12px; color: #6f665a;">
          Tip: You can reply directly to this email to respond to ${escapeHtml(name)}.
        </p>
      </div>
    </div>
  `;

  const text = [
    "Beyond Boundaries — New Contact Message",
    "----------------------------------------",
    `From: ${name} <${email}>`,
    `Affiliation: ${role}`,
    `Subject: ${topic}`,
    "",
    message
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        reply_to: email,
        subject,
        html,
        text
      })
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("Resend API error:", res.status, errBody);
      return jsonResponse(
        { ok: false, error: "Failed to deliver email. Please try again shortly." },
        502
      );
    }

    const data = await res.json().catch(() => ({}));
    return jsonResponse({ ok: true, id: data.id || null }, 200);
  } catch (err) {
    console.error("Contact email send error:", err);
    return jsonResponse(
      { ok: false, error: "Network error sending message. Please try again." },
      502
    );
  }
}
