export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

// Escape anything a customer typed before it goes into an email
export const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const zar = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' })
export const money = (n: number) => zar.format(n).replace(/\u00a0/g, ' ')

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

type Contact = { phone?: string; whatsapp?: string; email?: string }

export function emailHtml(opts: {
  heading: string
  body: string
  button?: { label: string; url: string }
  contact: Contact
}) {
  const { heading, body, button, contact } = opts

  const contactLines = [
    contact.phone && `Phone: ${esc(contact.phone)}`,
    contact.whatsapp && `WhatsApp: ${esc(contact.whatsapp)}`,
    contact.email && `Email: ${esc(contact.email)}`,
  ]
    .filter(Boolean)
    .join('<br>')

  return `<!doctype html>
<html>
<body style="margin:0;padding:0;">
<div style="background:#f4f4f5;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#050505;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold;border-bottom:4px solid #dc2626;">
        LYNN Printing &amp; Embroidery
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h1 style="margin:0 0 16px;font-size:22px;">${esc(heading)}</h1>
        ${body}
        ${
          button
            ? `<p style="margin:28px 0 8px;"><a href="${esc(button.url)}" style="background:#dc2626;color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:bold;display:inline-block;">${esc(button.label)}</a></p>`
            : ''
        }
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#fafafa;color:#555555;font-size:12px;line-height:1.6;">
        ${contactLines || 'LYNN Printing &amp; Embroidery'}
      </td>
    </tr>
  </table>
</div>
</body>
</html>`
}

export async function sendEmail(args: {
  to: string
  subject: string
  html: string
  replyTo?: string
}) {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) return { ok: false as const, code: 'no_email', error: 'Email is not set up yet.' }

  const from = Deno.env.get('MAIL_FROM') ?? 'LYNN Printing <onboarding@resend.dev>'

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [args.to],
      subject: args.subject,
      html: args.html,
      ...(args.replyTo ? { reply_to: args.replyTo } : {}),
    }),
  })

  if (!res.ok) {
    let message = 'The email service rejected the message.'
    try {
      const data = await res.json()
      if (data?.message) message = data.message
    } catch {
      /* not JSON */
    }
    return { ok: false as const, code: 'send_failed', error: message }
  }

  return { ok: true as const }
}