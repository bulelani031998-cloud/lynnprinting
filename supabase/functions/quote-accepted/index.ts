import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  corsHeaders, UUID, json, esc, money, emailHtml, sendEmail,
} from '../_shared/email.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    const { token } = await req.json()
    if (typeof token !== 'string' || !UUID.test(token)) {
      return json({ error: 'This quote link is not valid.' }, 400)
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    const { data: q } = await admin.from('quotes').select('*').eq('quote_token', token).maybeSingle()

    if (!q || !q.quote_sent_at || q.quote_amount == null) {
      return json({ error: 'This quote link is not valid.' }, 404)
    }
    if (q.accepted_at) return json({ ok: true, already: true })
    if (q.status === 'lost') {
      return json({ error: 'This quote is no longer available. Please contact us.' }, 410)
    }

    const today = new Date().toISOString().slice(0, 10)
    if (q.quote_valid_until && today > q.quote_valid_until) {
      return json({ error: 'This quote has expired. Please contact us for an updated quote.' }, 410)
    }

    const { data: updated, error } = await admin
      .from('quotes')
      .update({ accepted_at: new Date().toISOString(), status: 'won' })
      .eq('id', q.id)
      .is('accepted_at', null)
      .select('id')

    if (error) throw error
    if (!updated?.length) return json({ ok: true, already: true })

    // Tell the owner (best effort: accepting still works if email fails)
    try {
      const { data: settings } = await admin
        .from('site_settings').select('value').eq('key', 'contact').maybeSingle()
      const contact = settings?.value ?? {}
      const to = Deno.env.get('NOTIFY_EMAIL') || contact.email

      if (to) {
        await sendEmail({
          to,
          subject: `Quote accepted: ${q.name}`,
          replyTo: q.email,
          html: emailHtml({
            heading: 'A quote was accepted',
            contact: {},
            body: `
<p style="margin:0 0 16px;line-height:1.6;"><strong>${esc(q.name)}</strong> accepted the quote${q.service ? ` for <strong>${esc(q.service)}</strong>` : ''}.</p>
<p style="margin:0 0 4px;color:#555555;font-size:13px;">Quoted total</p>
<p style="margin:0 0 16px;font-size:26px;font-weight:bold;">${esc(money(Number(q.quote_amount)))}</p>
<p style="margin:0 0 16px;line-height:1.6;">Email: ${esc(q.email)}${q.phone ? `<br>Phone: ${esc(q.phone)}` : ''}</p>
<p style="margin:0;line-height:1.6;">Open the admin dashboard, Quotes tab, to take it from here.</p>`,
          }),
        })
      }
    } catch (err) {
      console.error('Could not email the owner', err)
    }

    return json({ ok: true })
  } catch (err) {
    console.error(err)
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
})