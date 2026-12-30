import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

/** Signup popup: passes the address to the backend, which sends the code. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  // Hidden field: only bots fill it. Look successful, do nothing.
  if (body?.website) return NextResponse.json({ ok: true })
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" },
      body: JSON.stringify({ email: String(body?.email || "").trim() }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    })
    if (r.ok) return NextResponse.json({ ok: true })
    const j = await r.json().catch(() => ({}))
    const message = r.status === 429 ? "Too many tries. Please wait a little and try again." : r.status === 400 ? j?.message : null
    return NextResponse.json({ message: message || "That didn't work. Please try again." }, { status: r.status === 404 ? 503 : r.status })
  } catch {
    return NextResponse.json({ message: "That didn't work. Please try again." }, { status: 502 })
  }
}
