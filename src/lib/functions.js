import { supabase } from '@/lib/supabase'

// Calls an edge function and always returns { ok, message?, code?, data? }
export async function invokeFunction(name, body) {
    const { data, error } = await supabase.functions.invoke(name, { body })

    if (error) {
        let payload = null
        try {
            payload = await error.context.json()
        } catch {
            /* not a JSON error response */
        }

        const unreachable = error.name === 'FunctionsFetchError'
        return {
            ok: false,
            code: payload?.code ?? (unreachable ? 'unreachable' : undefined),
            message:
                payload?.error ||
                (unreachable ? 'Could not reach the email service. Has the function been deployed?' : error.message),
        }
    }

    if (data?.error) return { ok: false, code: data.code, message: data.error }
    return { ok: true, data }
}