import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export const CONTACT_DEFAULTS = {
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    hours: '',
    facebook: '',
    instagram: '',
}

let cache = null
let inflight = false
const listeners = new Set()

function publish(value) {
    cache = { ...CONTACT_DEFAULTS, ...value }
    listeners.forEach((listener) => listener(cache))
}

// Call after saving in the admin so the whole site updates instantly
export function updateContactCache(value) {
    publish(value)
}

export function useContact() {
    const [contact, setContact] = useState(cache)

    useEffect(() => {
        listeners.add(setContact)

        if (cache) {
            setContact(cache)
        } else if (!inflight) {
            inflight = true
            supabase
                .from('site_settings')
                .select('value')
                .eq('key', 'contact')
                .maybeSingle()
                .then(({ data }) => publish(data?.value ?? {}))
                .catch(() => publish({}))
                .finally(() => {
                    inflight = false
                })
        }

        return () => {
            listeners.delete(setContact)
        }
    }, [])

    return { contact: contact ?? CONTACT_DEFAULTS, loaded: contact !== null }
}

export function telHref(number) {
    const digits = (number || '').replace(/[^\d+]/g, '')
    return digits ? `tel:${digits}` : null
}

// South African numbers starting with 0 become +27 for WhatsApp links
export function whatsappUrl(number) {
    let digits = (number || '').replace(/\D/g, '')
    if (!digits) return null
    if (digits.startsWith('0')) digits = '27' + digits.slice(1)
    return `https://wa.me/${digits}`
}

export function hasAnyContact(contact) {
    return ['phone', 'whatsapp', 'email', 'address', 'hours'].some((key) => contact[key])
}