import { formatPrice } from '@/lib/utils'

export function fmtDate(iso) {
    if (!iso) return null
    return new Date(`${iso}T00:00:00`).toLocaleDateString('en-ZA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    })
}

export function buildQuoteMessage({ name, service, amount, note, validUntil, link }) {
    const first = (name || '').trim().split(/\s+/)[0] || 'there'

    const lines = [
        `Hi ${first},`,
        '',
        `Thank you for your enquiry${service ? ` about ${service}` : ''}. Here is your quote from LYNN Printing & Embroidery:`,
        '',
        `Total: ${formatPrice(amount)}`,
    ]

    if (note) lines.push('', note)
    if (validUntil) lines.push('', `This quote is valid until ${fmtDate(validUntil)}.`)

    lines.push('', `You can view and accept it here: ${link}`, '', 'Kind regards,', 'LYNN Printing & Embroidery')
    return lines.join('\n')
}