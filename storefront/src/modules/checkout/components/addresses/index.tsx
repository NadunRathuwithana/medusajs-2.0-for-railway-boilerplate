"use client"

import { CheckCircleSolid } from "@medusajs/icons"
import { useToggleState } from "@medusajs/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import debounce from "lodash/debounce"

import { setAddresses } from "@lib/data/cart"
import compareAddresses from "@lib/util/compare-addresses"
import { isAddressesFormComplete } from "@lib/util/checkout-validation"
import { useLiveCheckout } from "@modules/checkout/context/live-checkout-context"
import { HttpTypes } from "@medusajs/types"
import { useActionState } from "react"
import BillingAddress from "../billing_address"
import ShippingAddress from "../shipping-address"
import { SubmitButton } from "../submit-button"

const Addresses = ({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const { state: sameAsBilling, toggle: toggleSameAsBilling } = useToggleState(
    cart?.shipping_address && cart?.billing_address
      ? compareAddresses(cart?.shipping_address, cart?.billing_address)
      : true
  )

  // Per-field red-border errors (see ShippingAddress/BillingAddress) and the
  // Review step's banner near "Place order" cover field errors. A failed save
  // (server or network) is shown below the form via saveError.
  const [, formAction] = useActionState(setAddresses, null)

  const formRef = useRef<HTMLFormElement>(null)
  // A failed save used to be silent: no address, no delivery, a disabled
  // Place order and no message. Now the customer sees what to do.
  const [saveError, setSaveError] = useState<string | null>(null)
  const { setAddressesComplete, registerFlush } = useLiveCheckout()

  // Edits are auto-saved shortly after typing stops. `dirty` tracks edits that
  // have not reached the server yet, and `inflight` the save currently
  // running, so the payment step can wait for both before leaving/placing the
  // order (otherwise a quick "Pay" tap could finish with no phone saved).
  const dirty = useRef(false)
  const inflight = useRef<Promise<void> | null>(null)

  // Exact on-screen values of the last successful save. Lets "Place order"
  // skip a redundant save (several server round trips) when nothing changed,
  // while autofill/paste changes still count because we compare real values.
  const lastSaved = useRef<string | null>(null)
  const snapshot = () =>
    formRef.current ? JSON.stringify(Array.from(new FormData(formRef.current).entries())) : ""

  const saveNow = useRef(async (force = true) => {
    if (!formRef.current) return
    const snap = snapshot()
    if (!force && snap === lastSaved.current) return
    dirty.current = false
    const run = (async () => {
      try {
        // setAddresses returns an error message instead of throwing.
        const err = await setAddresses(null, new FormData(formRef.current!))
        if (typeof err === "string" && err) {
          console.error("[checkout] address save failed:", err)
          dirty.current = true
          lastSaved.current = null
          setSaveError(err)
        } else {
          lastSaved.current = snap
          setSaveError(null)
        }
      } catch (e: any) {
        console.error("[checkout] address save failed:", e?.message)
        dirty.current = true
        lastSaved.current = null
        setSaveError(e?.message || "save failed")
      }
    })()
    inflight.current = run
    await run
    if (inflight.current === run) inflight.current = null
  }).current

  const debouncedSubmit = useRef(debounce(() => saveNow(true), 1500)).current

  useEffect(() => {
    registerFlush(async () => {
      debouncedSubmit.cancel()
      if (inflight.current) await inflight.current
      // Save what is on screen right before paying unless it is exactly what
      // was last saved (compared by value, so autofill/paste still saves).
      await saveNow(false)
    })
    return () => registerFlush(null)
  }, [registerFlush, debouncedSubmit, saveNow])

  // Re-check the form's *current on-screen* values on every keystroke —
  // synchronous, no network — so the Payment step's submit button reacts
  // instantly (e.g. disables itself the moment the phone field is
  // cleared) instead of only catching it ~1.5s later once the debounced
  // save reaches the server.
  const handleFormChange = () => {
    if (formRef.current) {
      setAddressesComplete(isAddressesFormComplete(new FormData(formRef.current)))
    }
    dirty.current = true
    debouncedSubmit()
  }

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-4">
        <h2 className="flex flex-row text-[20px] sm:text-[24px] font-bold text-bold gap-x-2 items-center">
          Shipping Address
          {cart?.shipping_address && <CheckCircleSolid className="text-green-500 w-6 h-6" />}
        </h2>
      </div>
      
      <form action={formAction} ref={formRef} onChange={handleFormChange} noValidate>
          <div className="pb-5">
            <ShippingAddress
              customer={customer}
              checked={sameAsBilling}
              onChange={toggleSameAsBilling}
              cart={cart}
              onCityChange={(kind) => {
                // A pick from the city list is a real edit (save it); the list
                // finishing loading only changes what "complete" means.
                if (kind === "picked") handleFormChange()
                else if (formRef.current) setAddressesComplete(isAddressesFormComplete(new FormData(formRef.current)))
              }}
            />

            {!sameAsBilling && (
              <div>
                <h2 className="text-[20px] font-bold text-bold pb-6 pt-8">
                  Billing address
                </h2>
                <BillingAddress cart={cart} />
              </div>
            )}
          </div>
        </form>
      {saveError && (
        <div
          role="alert"
          className="mt-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[14px] text-rose-800"
          data-testid="address-save-error"
        >
          <p className="font-medium">We couldn't save your delivery details.</p>
          <p className="mt-1">
            Check your connection and{" "}
            <button type="button" className="underline font-medium" onClick={() => saveNow(true)}>
              try again
            </button>
            , or order on{" "}
            <a href="https://wa.me/94779497859" target="_blank" rel="noopener noreferrer" className="underline font-medium">
              WhatsApp
            </a>
            .
          </p>
        </div>
      )}
      <div className="h-px w-full bg-gray-100 my-5" />
    </div>
  )
}

export default Addresses
