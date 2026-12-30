/**
 * Resend contacts: the one place that knows who unsubscribed (their own
 * broadcast unsubscribe link writes there too), and the weekly list.
 * Needs the full-access key in RESEND_BROADCAST_API_KEY.
 */
const API = "https://api.resend.com"
const WEEKLY = "Cardle weekly"
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const key = process.env.RESEND_BROADCAST_API_KEY
  if (!key) throw new Error("RESEND_BROADCAST_API_KEY is not set")
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    })
    if (r.status === 429 && attempt < 4) {
      await wait(1500 * (attempt + 1))
      continue
    }
    return { status: r.status, json: await r.json().catch(() => ({})) }
  }
}
const must = (r: { status: number; json: any }, what: string) => {
  if (r.status >= 300) throw new Error(`Resend ${what} ${r.status}: ${r.json?.message || r.json?.name || "failed"}`)
  return r.json
}
const at = (email: string) => `/contacts/${encodeURIComponent(email.trim().toLowerCase())}`

async function getContact(email: string) {
  const r = await call("GET", at(email))
  if (r.status === 404) return null
  return must(r, "get contact")
}

/** Throws when Resend can't answer, so a send is skipped rather than risked. */
export async function isUnsubscribed(email: string) {
  return !!(await getContact(email))?.unsubscribed
}

export async function setUnsubscribed(email: string, unsubscribed: boolean) {
  if (await getContact(email)) must(await call("PATCH", at(email), { unsubscribed }), "update contact")
  else must(await call("POST", "/contacts", { email: email.trim().toLowerCase(), unsubscribed }), "create contact")
}

export async function weeklySegmentId(): Promise<string> {
  if (process.env.RESEND_SEGMENT_ID) return process.env.RESEND_SEGMENT_ID
  const list: any[] = must(await call("GET", "/segments?limit=100"), "list segments")?.data ?? []
  const hit = list.find((s) => s?.name === WEEKLY)
  if (hit?.id) return hit.id
  return must(await call("POST", "/segments", { name: WEEKLY }), "create segment").id
}

async function segmentEmails(id: string) {
  const have = new Set<string>()
  let after = ""
  for (let page = 0; page < 100; page++) {
    const j = must(await call("GET", `/contacts?limit=100&segment_id=${id}${after ? `&after=${after}` : ""}`), "list contacts")
    const data: any[] = j?.data ?? []
    data.forEach((c) => have.add(String(c.email).toLowerCase()))
    if (!j?.has_more || !data.length) break
    after = data[data.length - 1].id
    await wait(600)
  }
  return have
}

/** Puts one address on the weekly list. Never re-subscribes someone who opted out. */
export async function addToWeekly(email: string, firstName?: string | null, segmentId?: string) {
  const e = email.trim().toLowerCase()
  const id = segmentId || (await weeklySegmentId())
  const c = await getContact(e)
  if (c?.unsubscribed) return false
  if (c) must(await call("POST", `${at(e)}/segments/${id}`), "add to segment")
  else must(await call("POST", "/contacts", { email: e, first_name: firstName || undefined, unsubscribed: false, segments: [{ id }] }), "create contact")
  return true
}

/** Adds everyone missing from the weekly list. Paced for Resend's rate limit. */
export async function syncWeekly(people: { email: string; first_name?: string | null }[]) {
  const id = await weeklySegmentId()
  const have = await segmentEmails(id)
  let added = 0
  let failed = 0
  for (const x of people) {
    if (have.has(x.email.toLowerCase())) continue
    try {
      if (await addToWeekly(x.email, x.first_name, id)) added++
    } catch {
      failed++
    }
    await wait(1100)
  }
  return { id, size: have.size + added, added, failed }
}
