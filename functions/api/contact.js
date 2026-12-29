const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const clean = (value, max = 2000) => String(value ?? "").trim().slice(0, max);
const escapeHtml = (value) => clean(value, 5000).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // Honeypot: silently accept bot submissions without storing them.
  if (clean(body.company_website)) return json({ ok: true });

  const lead = {
    full_name: clean(body.full_name, 120),
    phone: clean(body.phone, 40),
    email: clean(body.email, 254),
    service_needed: clean(body.service_needed, 120),
    preferred_start_timing: clean(body.preferred_start_timing, 120),
    city_area: clean(body.city_area, 120),
    message: clean(body.message, 5000),
    consent_to_contact: body.consent_to_contact === true || body.consent_to_contact === "true" || body.consent_to_contact === "on",
  };

  if (!lead.full_name || !lead.phone || !lead.email || !lead.message || !lead.consent_to_contact) {
    return json({ ok: false, error: "Please complete the required fields." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return json({ ok: false, error: "Please enter a valid email address." }, 400);
  }
  if (!env.DB) {
    return json({ ok: false, error: "Form storage is not configured yet." }, 503);
  }

  const createdAt = new Date().toISOString();
  const userAgent = clean(request.headers.get("user-agent"), 500);
  const referer = clean(request.headers.get("referer"), 500);

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS contact_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      service_needed TEXT,
      preferred_start_timing TEXT,
      city_area TEXT,
      message TEXT NOT NULL,
      consent_to_contact INTEGER NOT NULL,
      user_agent TEXT,
      referer TEXT,
      status TEXT NOT NULL DEFAULT 'new'
    )
  `).run();

  const result = await env.DB.prepare(`
    INSERT INTO contact_submissions
      (created_at, full_name, phone, email, service_needed, preferred_start_timing,
       city_area, message, consent_to_contact, user_agent, referer)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    createdAt, lead.full_name, lead.phone, lead.email, lead.service_needed,
    lead.preferred_start_timing, lead.city_area, lead.message,
    lead.consent_to_contact ? 1 : 0, userAgent, referer,
  ).run();

  // Optional email notification through Resend. Storage succeeds even if email is not configured.
  if (env.RESEND_API_KEY && env.CONTACT_NOTIFY_EMAIL) {
    const from = env.CONTACT_FROM_EMAIL || "Nestshire Website <onboarding@resend.dev>";
    const rows = [
      ["Name", lead.full_name], ["Phone", lead.phone], ["Email", lead.email],
      ["Service needed", lead.service_needed], ["Preferred start", lead.preferred_start_timing],
      ["City / area", lead.city_area], ["Message", lead.message],
    ].filter(([, v]) => v);
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [env.CONTACT_NOTIFY_EMAIL],
          reply_to: lead.email,
          subject: `New Nestshire care request from ${lead.full_name}`,
          html: `<h2>New Nestshire care request</h2>` + rows.map(([k, v]) =>
            `<p><strong>${escapeHtml(k)}:</strong><br>${escapeHtml(v).replace(/\n/g, "<br>")}</p>`).join(""),
          text: rows.map(([k, v]) => `${k}: ${v}`).join("\n\n"),
        }),
      });
    } catch {
      // The D1 record is the durable copy; do not fail the visitor submission for email errors.
    }
  }

  return json({ ok: true, id: result.meta?.last_row_id ?? null });
}

export async function onRequestGet() {
  return json({ ok: true, service: "Nestshire contact form" });
}
