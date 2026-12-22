"use client"

import { RadioGroup } from "@headlessui/react"
import { CheckCircleSolid } from "@medusajs/icons"
import { clx } from "@medusajs/ui"

import Radio from "@modules/common/components/radio"
import ErrorMessage from "@modules/checkout/components/error-message"
import { useEffect, useRef, useState } from "react"
import { setShippingMethod } from "@lib/data/cart"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { trackAddShippingInfo } from "@lib/analytics/track"
import { wasEventTracked, markEventTracked } from "@lib/analytics/dedup"

type ShippingProps = {
  cart: HttpTypes.StoreCart
  availableShippingMethods: HttpTypes.StoreCartShippingOption[] | null
}

const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedShippingMethod = availableShippingMethods?.find(
    (method) => method.id === cart.shipping_methods?.at(-1)?.shipping_option_id
  )

  const set = async (id: string) => {
    setIsLoading(true)
    await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
      .then(() => {
        // Dedup per cart — re-selecting the same or a different method
        // shouldn't re-fire this once the step has been completed once.
        if (wasEventTracked("shipping_info", cart.id)) return
        const method = availableShippingMethods?.find((m) => m.id === id)
        trackAddShippingInfo({
          items: cart.items ?? [],
          total: cart.total,
          currency: cart.currency_code,
          shippingTier: method?.name,
        })
        markEventTracked("shipping_info", cart.id)
      })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    setError(null)
  }, [])

  // One-shot guard: auto-select fires at most once per mount.
  // Previously isLoading was in the deps, causing a re-fire when loading finished
  // if the RSC hadn't updated selectedShippingMethod yet — resulting in duplicate API calls.
  const autoSelectedRef = useRef(false)

  // Auto-select the first shipping method if none is selected
  useEffect(() => {
    if (
      !autoSelectedRef.current &&
      availableShippingMethods?.length &&
      !selectedShippingMethod?.id
    ) {
      autoSelectedRef.current = true
      set(availableShippingMethods[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableShippingMethods, selectedShippingMethod])

  // Delivery is usually auto-selected on the server when the address is
  // saved, so the click path above never runs: report the step once here.
  useEffect(() => {
    if (!selectedShippingMethod?.id || !cart.shipping_address?.address_1) return
    if (wasEventTracked("shipping_info", cart.id)) return
    trackAddShippingInfo({
      items: cart.items ?? [],
      total: cart.total,
      currency: cart.currency_code,
      shippingTier: selectedShippingMethod.name,
    })
    markEventTracked("shipping_info", cart.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShippingMethod?.id, cart.shipping_address?.address_1])

  // If no address is set, we don't show the shipping options as actionable
  const isAddressSet = !!cart.shipping_address?.country_code
  
  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-4">
        <h2 className="flex flex-row text-[20px] sm:text-[24px] font-bold text-bold gap-x-2 items-center">
          Delivery
          {cart.shipping_methods?.length ? (
            <CheckCircleSolid className="text-green-500 w-6 h-6" />
          ) : null}
        </h2>
      </div>
      
      {isAddressSet && !availableShippingMethods?.length ? (
        // Used to render an empty list, which left Place order disabled with
        // no explanation.
        <div className="pb-4" role="alert" data-testid="delivery-options-unavailable">
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-amber-900 text-[15px]">
            <p className="font-medium">We couldn't load delivery options right now.</p>
            <p className="mt-1">
              <button type="button" className="underline font-medium" onClick={() => window.location.reload()}>
                Refresh the page
              </button>{" "}
              to try again, or order on{" "}
              <a href="https://wa.me/94779497859" target="_blank" rel="noopener noreferrer" className="underline font-medium">
                WhatsApp
              </a>
              . Your cart is saved.
            </p>
          </div>
        </div>
      ) : isAddressSet ? (
        <div data-testid="delivery-options-container">
          <div className="pb-4">
            <RadioGroup value={selectedShippingMethod?.id ?? ""} onChange={set} className="flex flex-col gap-2">
              {availableShippingMethods?.map((option) => {
                const isSelected = option.id === selectedShippingMethod?.id
                return (
                  <RadioGroup.Option
                    key={option.id}
                    value={option.id}
                    data-testid="delivery-option-radio"
                    className={clx(
                      "flex items-center justify-between cursor-pointer p-4 border rounded-2xl transition-colors hover:bg-gray-50 min-h-[64px]",
                      {
                        "border-black bg-gray-50": isSelected,
                        "border-gray-200 bg-white": !isSelected,
                      }
                    )}
                  >
                    <div className="flex items-center gap-x-4">
                      <Radio checked={isSelected} />
                      <div className="flex flex-col">
                        <span className="text-[15px] font-medium text-gray-900">{option.name}</span>
                        <span className="text-[13px] text-gray-500 mt-0.5">Approx. 3-10 working days</span>
                      </div>
                    </div>
                    <span className="text-[15px] font-bold text-gray-900">
                      {convertToLocale({
                        amount: option.amount!,
                        currency_code: cart?.currency_code,
                      })}
                    </span>
                  </RadioGroup.Option>
                )
              })}
            </RadioGroup>
          </div>

          <ErrorMessage
            error={error}
            data-testid="delivery-option-error-message"
          />
        </div>
      ) : (
        <div className="pb-4">
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-gray-500 text-[15px]">
            Please enter your shipping address to view available delivery options.
          </div>
        </div>
      )}
      
      <div className="h-px w-full bg-gray-100 my-4" />
    </div>
  )
}

export default Shipping
