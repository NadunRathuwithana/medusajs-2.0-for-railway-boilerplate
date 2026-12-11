"use client"

import { CheckCircleSolid } from "@medusajs/icons"
import { useToggleState } from "@medusajs/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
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
  // Review step's banner near "Place order" cover error display now — this
  // action's own message is intentionally not rendered here anymore.
  const [, formAction] = useActionState(setAddresses, null)

  const formRef = useRef<HTMLFormElement>(null)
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
        await setAddresses(null, new FormData(formRef.current!))
        lastSaved.current = snap
      } catch (e) {
        dirty.current = true
        lastSaved.current = null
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
      <div className="h-px w-full bg-gray-100 my-5" />
    </div>
  )
}

export default Addresses
