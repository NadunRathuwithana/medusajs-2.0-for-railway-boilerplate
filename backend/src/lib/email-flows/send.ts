/** Thin Resend REST helpers (the SDK version here predates broadcasts). */

const API = "https://api.resend.com"

export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
  from?: string
  replyTo?: string
  tag: string
  headers?: Record<string, string>
}) {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error("RESEND_API_KEY is not set")
  const r = await fetch(`${API}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: opts.from ?? "Cardle <hello@cardle.lk>",
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      reply_to: opts.replyTo ?? "hello@cardle.lk",
      headers: opts.headers,
      tags: [{ name: "flow", value: opts.tag }],
    }),
    signal: AbortSignal.timeout(20_000),
  })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Resend ${r.status}: ${j?.message || j?.name || "send failed"}`)
  return j?.id as string | undefined
}

/**
 * Sends a broadcast to the "All Contacts" segment (or RESEND_SEGMENT_ID).
 * Needs a full-access key in RESEND_BROADCAST_API_KEY: the normal key can only send single emails.
 */
export async function sendBroadcast(opts: { subject: string; html: string; name: string }) {
  const key = process.env.RESEND_BROADCAST_API_KEY
  if (!key) throw new Error("RESEND_BROADCAST_API_KEY is not set")
  const h = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }

  let segmentId = process.env.RESEND_SEGMENT_ID
  if (!segmentId) {
    for (const path of ["/segments", "/audiences"]) {
      const r = await fetch(`${API}${path}`, { headers: h, signal: AbortSignal.timeout(20_000) })
      if (!r.ok) continue
      const j: any = await r.json()
      const list: any[] = j?.data ?? []
      const hit = list.find((s) => /^all contacts$/i.test(String(s?.name || "").trim())) ?? (list.length === 1 ? list[0] : null)
      if (hit?.id) {
        segmentId = hit.id
        break
      }
    }
  }
  if (!segmentId) throw new Error('No "All Contacts" segment found in Resend; set RESEND_SEGMENT_ID')

  const r = await fetch(`${API}/broadcasts`, {
    method: "POST",
    headers: h,
    body: JSON.stringify({
      segment_id: segmentId,
      from: "Cardle <news@cardle.lk>",
      reply_to: "hello@cardle.lk",
      subject: opts.subject,
      html: opts.html,
      name: opts.name,
      send: true,
    }),
    signal: AbortSignal.timeout(30_000),
  })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Resend broadcast ${r.status}: ${j?.message || j?.name || "failed"}`)
  return j?.id as string | undefined
}
