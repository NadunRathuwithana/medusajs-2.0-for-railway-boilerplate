"use client"

import { Dialog } from "@headlessui/react"
import { usePathname } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"

const KEY = "cardle_signup_popup"
const DELAY_MS = 20_000
const ENABLED = process.env.NEXT_PUBLIC_SIGNUP_POPUP === "true"

/** Pages where the popup would get between a shopper and paying, or makes no sense. */
const QUIET = /\/(checkout|cart|order|account|coming-soon|maintenance)(\/|$)/

const seen = () => {
  try {
    return !!localStorage.getItem(KEY)
  } catch {
    return true // can't remember a "no", so don't ask
  }
}
const remember = (v: string) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {}
}

/**
 * "10% off your first Cardle" email signup. Shows once per browser, after 20
 * seconds, never over the cart drawer or another dialog, and never to
 * visitors who came from one of our emails.
 */
export default function SignupPopup() {
  const pathname = usePathname() || ""
  const quiet = QUIET.test(pathname)
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState("")

  useEffect(() => {
    if (!ENABLED || quiet || seen()) return
    if (new URLSearchParams(window.location.search).get("utm_source") === "email") {
      remember("email")
      return
    }
    let t: ReturnType<typeof setTimeout>
    const tryOpen = () => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")
      if (document.hidden || typing || document.querySelector('[role="dialog"]')) t = setTimeout(tryOpen, 5_000)
      else if (!seen()) {
        remember("shown")
        setOpen(true)
      }
    }
    t = setTimeout(tryOpen, DELAY_MS)
    return () => clearTimeout(t)
  }, [quiet])

  if (!ENABLED) return null

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (state === "sending") return
    const website = new FormData(e.currentTarget).get("website")
    setState("sending")
    setError("")
    try {
      const r = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      })
      if (r.ok) {
        remember("joined")
        setState("done")
        return
      }
      setError((await r.json().catch(() => null))?.message || "That didn't work. Please try again.")
    } catch {
      setError("You seem to be offline. Please try again.")
    }
    setState("idle")
  }

  return (
    <Dialog open={open && !quiet} onClose={() => setOpen(false)} className="relative z-[80]">
      <div className="fixed inset-0 bg-black/45" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <Dialog.Panel className="relative w-full max-w-[400px] overflow-hidden rounded-3xl bg-white text-[#23261a]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/email/signup-popup.jpg" alt="Woman carrying a Sierra Tote" width={860} height={580} className="block h-auto w-full bg-[#dcd3e2]" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3.5 top-3.5 grid h-11 w-11 place-items-center rounded-full bg-white"
            >
              <svg width="16" height="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l12 12M14 2L2 14" />
              </svg>
            </button>
            <div className="px-6 pb-6 pt-6">
              {state === "done" ? (
                <div role="status">
                  <Dialog.Title className="text-[30px] font-bold leading-[34px] tracking-tight">Check your inbox</Dialog.Title>
                  <p className="mb-5 mt-2.5 text-base leading-6">
                    If this is your first Cardle, your 10% off code is on its way to <b className="break-words">{email}</b>. Look in Promotions or Spam if you can&apos;t see it.
                  </p>
                  <button type="button" onClick={() => setOpen(false)} className="h-[54px] w-full rounded-full bg-[#23261a] text-base font-semibold text-white">
                    Keep shopping
                  </button>
                </div>
              ) : (
                <form onSubmit={submit}>
                  <Dialog.Title className="text-[30px] font-bold leading-[34px] tracking-tight">10% off your first Cardle</Dialog.Title>
                  <p className="mb-4 mt-2.5 text-base leading-6">Leave your email and we send the code right away.</p>
                  <label htmlFor="signup-email" className="sr-only">Your email</label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="email"
                    placeholder="Your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!error}
                    aria-describedby={error ? "signup-error" : undefined}
                    className="h-[54px] w-full rounded-full border-[1.5px] border-[#b9b8b0] px-5 text-base placeholder:text-[#6a6c62] focus:border-[#23261a] focus:outline-none focus:ring-1 focus:ring-[#23261a]"
                  />
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
                  {error && <p id="signup-error" role="alert" className="mt-2 px-2 text-sm text-red-700">{error}</p>}
                  <button type="submit" disabled={state === "sending"} className="mt-2.5 h-[54px] w-full rounded-full bg-[#23261a] text-base font-semibold text-white disabled:opacity-60">
                    {state === "sending" ? "Sending" : "Send my code"}
                  </button>
                  <button type="button" onClick={() => setOpen(false)} className="mx-auto mt-1 block h-11 px-4 text-sm underline">No thanks</button>
                  <p className="text-center text-[13px] leading-[19px] text-[#6a6c62]">
                    We also send one email a week. Unsubscribe any time. <a href="/lk/privacy" className="underline">Privacy</a>
                  </p>
                </form>
              )}
            </div>
          </Dialog.Panel>
        </div>
      </div>
    </Dialog>
  )
}
