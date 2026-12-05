import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  corsHeaders, UUID, json, esc, money, formatDate, emailHtml, sendEmail,
} from '../_shared/email.ts'

const ORDER_STATUS: Record<string, string> = {
  pending: 'Received',
  proof_sent: 'Proof sent',
  approved: 'Approved',
  in_production: 'In production',
  ready: 'Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    // Act as the signed-in user, so the database rules still apply
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
    )

    const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin')
    if (adminError || !isAdmin) return json({ error: 'You do not have permission to do this.' }, 403)

    if (!Deno.env.get('RESEND_API_KEY')) {
      return json({ error: 'Email is not set up yet.', code: 'no_email' }, 501)
    }

    const body = await req.json()
    const kind = body.kind
    const id = body.id
    if ((kind !== 'quote' && kind !== 'order') || typeof id !== 'string' || !UUID.test(id)) {
      return json({ error: 'Invalid request.' }, 400)
    }

    const siteUrl = (
      typeof body.siteUrl === 'string' && /^https?:\/\/[^\s]+$/.test(body.siteUrl)
        ? body.siteUrl
        : Deno.env.get('SITE_URL') ?? ''
    ).replace(/\/$/, '')

    const { data: settings } = await supabase
      .from('site_settings').select('value').eq('key', 'contact').maybeSingle()
    const contact = settings?.value ?? {}
    const replyTo: string | undefined = contact.email || undefined

    // ---------------- QUOTE ----------------
    if (kind === 'quote') {
      const { data: q } = await supabase
        .from('quotes').select('*, products(name)').eq('id', id).maybeSingle()

      if (!q) return json({ error: 'Quote request not found.' }, 404)
      if (q.quote_amount == null) return json({ error: 'Please enter a price first.' }, 400)

      const first = String(q.name).trim().split(/\s+/)[0] || 'there'
      const about = q.service || q.products?.name
      const link = `${siteUrl}/quote/${q.quote_token}`

      const html = emailHtml({
        heading: 'Your quote',
        contact,
        button: { label: 'View and accept your quote', url: link },
        body: `
<p style="margin:0 0 16px;line-height:1.6;">Hi ${esc(first)},</p>
<p style="margin:0 0 16px;line-height:1.6;">Thank you for your enquiry${about ? ` about <strong>${esc(about)}</strong>` : ''}. Here is your quote:</p>
<p style="margin:0 0 4px;color:#555555;font-size:13px;">Total</p>
<p style="margin:0 0 16px;font-size:30px;font-weight:bold;">${esc(money(Number(q.quote_amount)))}</p>
${q.quote_note ? `<p style="margin:0 0 16px;line-height:1.6;white-space:pre-line;">${esc(q.quote_note)}</p>` : ''}
${q.quote_valid_until ? `<p style="margin:0 0 16px;color:#555555;">Valid until ${esc(formatDate(q.quote_valid_until))}.</p>` : ''}
<p style="margin:0;line-height:1.6;">You can view the quote and accept it online with the button below. If you have any questions, just reply to this email.</p>`,
      })

      const sent = await sendEmail({
        to: q.email,
        subject: 'Your quote from LYNN Printing & Embroidery',
        html,
        replyTo,
      })
      if (!sent.ok) return json({ error: sent.error, code: sent.code }, sent.code === 'no_email' ? 501 : 502)

      const sentAt = new Date().toISOString()
      const status = ['new', 'contacted'].includes(q.status) ? 'quoted' : q.status
      await supabase.from('quotes').update({ quote_sent_at: sentAt, status }).eq('id', q.id)

      return json({ ok: true, sentAt, status })
    }

    // ---------------- ORDER ----------------
    const { data: o } = await supabase
      .from('orders').select('*, order_items(*)').eq('id', id).maybeSingle()

    if (!o) return json({ error: 'Order not found.' }, 404)
    if (!o.contact_email) return json({ error: 'This order has no customer email.' }, 400)

    const first = String(o.contact_name ?? '').trim().split(/\s+/)[0] || 'there'
    const rows = (o.order_items ?? [])
      .map((i: any) => {
        const options = [i.size, i.color].filter(Boolean).join(', ')
        const line = i.unit_price != null ? money(Number(i.unit_price) * i.quantity) : 'Price on request'
        return `<tr>
<td style="padding:6px 0;">${esc(i.quantity)} &times; ${esc(i.product_name)}${options ? ` (${esc(options)})` : ''}</td>
<td style="padding:6px 0;text-align:right;">${esc(line)}</td></tr>`
      })
      .join('')

    const html = emailHtml({
      heading: `Update on order #${o.order_number}`,
      contact,
      button: { label: 'View your order', url: `${siteUrl}/account` },
      body: `
<p style="margin:0 0 16px;line-height:1.6;">Hi ${esc(first)},</p>
<p style="margin:0 0 16px;line-height:1.6;">Status: <strong>${esc(ORDER_STATUS[o.status] ?? o.status)}</strong></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;border-top:1px solid #eeeeee;border-bottom:1px solid #eeeeee;">${rows}</table>
<p style="margin:0 0 4px;color:#555555;font-size:13px;">Total</p>
<p style="margin:0 0 16px;font-size:26px;font-weight:bold;">${o.total != null ? esc(money(Number(o.total))) : 'To be confirmed'}</p>
<p style="margin:0;line-height:1.6;">If you have any questions, just reply to this email.</p>`,
    })

    const sent = await sendEmail({
      to: o.contact_email,
      subject: `Update on your order #${o.order_number}`,
      html,
      replyTo,
    })
    if (!sent.ok) return json({ error: sent.error, code: sent.code }, sent.code === 'no_email' ? 501 : 502)

    return json({ ok: true })
  } catch (err) {
    console.error(err)
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
})