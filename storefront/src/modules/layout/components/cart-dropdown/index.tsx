"use client"

import { Dialog, Transition } from "@headlessui/react"
import { usePathname } from "next/navigation"
import { Fragment, useEffect, useRef, useState, useTransition } from "react"
import { convertToLocale } from "@lib/util/money"
import { liveOffers } from "@lib/offers"
import { HttpTypes } from "@medusajs/types"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemAddons from "@modules/common/components/line-item-addons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import {
  ShoppingBag,
  X,
  Lock,
  Minus,
  Plus,
} from "lucide-react"
import { syncCart, updateLineItem } from "@lib/data/cart"
import Spinner from "@modules/common/icons/spinner"
import { getPricesForItem } from "@lib/util/get-product-price"
import { getPercentageDiff } from "@lib/util/get-precentage-diff"

const CartDropdown = ({
  cart: cartState,
}: {
  cart?: HttpTypes.StoreCart | null
}) => {
  const [cartOpen, setCartOpen] = useState(false)

  const lastSync = useRef(0)
  const open = () => {
    setCartOpen(true)
    // Show what we have instantly, then re-price against live products/discounts.
    if (Date.now() - lastSync.current > 20_000 && (cartState?.items?.length ?? 0) > 0) {
      lastSync.current = Date.now()
      syncCart().catch(() => {})
    }
  }
  const close = () => setCartOpen(false)

  // Packing extras are charged in the total but never shown as products.
  const productItems = (cartState?.items ?? []).filter((i: any) => !i?.metadata?.packing)
  const packingItems = (cartState?.items ?? []).filter((i: any) => i?.metadata?.packing)
  // "Check out" always goes straight to checkout. Sending 2/5/8-bag carts
  // through the cart page (for the Buy 2 Get 1 picker) added a step and lost
  // orders, even while that promo was off.
  const checkoutHref = "/checkout"

  const totalItems =
    productItems.reduce((acc, item) => {
      return acc + item.quantity
    }, 0) || 0

  const subtotal = (cartState?.item_subtotal ?? (cartState?.subtotal ? cartState.subtotal - (cartState?.shipping_total ?? 0) : 0)) - (cartState?.discount_total ?? 0)
  const itemRef = useRef<number>(totalItems || 0)
  const pathname = usePathname()

  // auto-open cart drawer when adding items
  useEffect(() => {
    if (
      itemRef.current !== totalItems &&
      !pathname.includes("/cart") &&
      totalItems > itemRef.current
    ) {
      open()
    }
    itemRef.current = totalItems
  }, [totalItems, pathname])

  return (
    <div className="h-full z-50">
      <button
        className="hover:text-ui-fg-base flex items-center h-full px-3 -mx-3"
        onClick={open}
        aria-label="Open cart"
        data-testid="nav-cart-link"
      >
        <div className="relative flex items-center justify-center">
          <ShoppingBag className="w-5 h-5 text-gray-800" strokeWidth={1.5} />
          {totalItems > 0 && (
            <span className="absolute -top-1.5 -right-2 flex min-w-[16px] h-[16px] px-1 items-center justify-center rounded-full bg-black text-[9px] font-bold text-white ring-2 ring-white">
              {totalItems}
            </span>
          )}
        </div>
      </button>

      <Transition.Root show={cartOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={close}>
          <Transition.Child
            as={Fragment}
            enter="ease-in-out duration-500"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in-out duration-500"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-0 overflow-hidden">
              <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full sm:pl-10">
                <Transition.Child
                  as={Fragment}
                  enter="transform transition ease-in-out duration-500 sm:duration-700"
                  enterFrom="translate-x-full"
                  enterTo="translate-x-0"
                  leave="transform transition ease-in-out duration-500 sm:duration-700"
                  leaveFrom="translate-x-0"
                  leaveTo="translate-x-full"
                >
                  <Dialog.Panel className="pointer-events-auto w-screen max-w-full sm:max-w-[480px] bg-white shadow-2xl flex flex-col rounded-none sm:rounded-l-3xl overflow-hidden relative">
                    {/* Header */}
                    <div className="flex items-center justify-between p-8 pb-6 border-b border-gray-100 relative z-0">
                      <div className="flex items-baseline gap-4">
                        <h2 className="text-[32px] font-bold tracking-tight text-bold flex items-start leading-none">
                          Cart
                          <sup className="text-sm font-semibold ml-0.5 text-bold">
                            {totalItems}
                          </sup>
                        </h2>
                      </div>
                      <button
                        onClick={close}
                        aria-label="Close cart"
                        className="tap tap-sm p-2.5 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors"
                      >
                        <X className="w-5 h-5 text-gray-500" />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar bg-white relative z-0">
                      {cartState && productItems.length ? (
                        <div className="flex flex-col p-8 gap-y-8">
                          {[...productItems]
                            .sort((a, b) =>
                              (a.created_at ?? "") > (b.created_at ?? "")
                                ? -1
                                : 1
                            )
                            .map((item) => (
                              <SidebarCartItem key={item.id} item={item} close={close} />
                            ))}
                          {packingItems.length > 0 && (
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 text-[13px] text-gray-600">
                              <span>Packing: {packingItems.map((i: any) => i.metadata?.packing_name || "Extra").join(", ")}</span>
                              <span className="font-medium text-gray-900">
                                +{convertToLocale({ amount: packingItems.reduce((a: number, i: any) => a + Number(i.unit_price || 0) * i.quantity, 0), currency_code: cartState!.currency_code })}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full p-8 text-center gap-y-4">
                          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                            <ShoppingBag className="w-6 h-6 text-gray-400" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900">
                            Your cart is empty
                          </h3>
                          <p className="text-gray-500 text-sm max-w-[250px]">
                            Looks like you haven't added anything to your cart
                            yet.
                          </p>
                          <LocalizedClientLink href="/store" className="mt-4">
                            <button
                              onClick={close}
                              className="px-6 py-3 bg-black text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
                            >
                              Explore products
                            </button>
                          </LocalizedClientLink>
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    {cartState &&
                      productItems.length > 0 && (
                        <div className="border-t border-gray-100 bg-[#fafafa] flex flex-col pb-8 pt-6 px-8 relative z-20">
                          {/* Offers from the ads, repeated where people decide */}
                          {liveOffers().length > 0 && (
                            <ul className="mb-4 flex flex-col gap-1 text-[13px] text-green-800" data-testid="cart-offers">
                              {liveOffers().map((o) => (
                                <li key={o.key} className="flex items-center gap-2">
                                  <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                                    {o.badge}
                                  </span>
                                  <span>{o.key === "mintpay" ? "with Mintpay, taken off by Mintpay" : "with selected bank cards, applied by your bank"}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {/* Subtotal */}
                          <div className="flex justify-between items-start mb-6">
                            <p className="text-sm text-gray-600 max-w-[180px] leading-relaxed">
                              Shipping calculated at checkout
                            </p>
                            <div className="text-right">
                              <p className="text-sm text-gray-500 mb-1">
                                Subtotal
                              </p>
                              <p className="text-2xl font-bold text-bold tracking-tight">
                                {convertToLocale({
                                  amount: subtotal,
                                  currency_code: cartState.currency_code,
                                })}
                              </p>
                            </div>
                          </div>

                          {/* Checkout Button */}
                          <LocalizedClientLink
                            href={checkoutHref}
                            onClick={close}
                            className="w-full block"
                          >
                            <button className="w-full h-[60px] bg-[#111111] hover:bg-black text-white rounded-[16px] flex items-center justify-center gap-2 font-medium text-[16px] transition-colors shadow-lg">
                              <Lock className="w-4 h-4" />
                              Check out
                            </button>
                          </LocalizedClientLink>

                          {/* View full cart */}
                          <LocalizedClientLink
                            href="/cart"
                            onClick={close}
                            className="w-full text-center text-sm text-gray-500 hover:text-gray-700 transition-colors mt-4"
                          >
                            View full cart
                          </LocalizedClientLink>
                        </div>
                      )}
                  </Dialog.Panel>
                </Transition.Child>
              </div>
            </div>
          </div>
        </Dialog>
      </Transition.Root>
    </div>
  )
}

export default CartDropdown

const SidebarCartItem = ({ item, close }: { item: any; close: () => void }) => {
  const [optimisticQty, setOptimisticQty] = useState(item.quantity)
  const [isPending, startTransition] = useTransition()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestQtyRef = useRef(item.quantity)
  const [qtyError, setQtyError] = useState<string | null>(null)

  // Sync optimistic qty when server state arrives (and we're not mid-update)
  useEffect(() => {
    if (!isPending && !debounceRef.current) {
      setOptimisticQty(item.quantity)
    }
    latestQtyRef.current = item.quantity
  }, [item.quantity, isPending])

  const changeQuantity = (newQty: number) => {
    if (newQty < 1 || newQty > 20) return
    setOptimisticQty(newQty)
    setQtyError(null)

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(() => {
      // Clear the handle so server state can sync back in after this update.
      debounceRef.current = null
      startTransition(async () => {
        try {
          await updateLineItem({
            lineId: item.id,
            quantity: newQty,
          })
        } catch (err: any) {
          setOptimisticQty(item.quantity) // Revert on error
          setQtyError("Could not update quantity. Please try again.")
        }
      })
    }, 500)
  }

  const { currency_code, calculated_price_number, original_price_number } =
    getPricesForItem(item) ?? {}
  const adjustmentsSum = (item.adjustments || []).reduce(
    (acc: number, adj: any) => adj.amount + acc,
    0
  )

  const originalPrice = (original_price_number || 0) * optimisticQty
  const currentPrice =
    (calculated_price_number || 0) * optimisticQty - adjustmentsSum
  const hasReducedPrice = currentPrice < originalPrice

  const formatPrice = (amount: number) =>
    convertToLocale({ amount, currency_code: currency_code || "USD" })

  return (
    <div className="flex gap-6 w-full">
      {/* Thumbnail */}
      <LocalizedClientLink
        href={`/products/${item.variant?.product?.handle}`}
        onClick={close}
        className="w-[100px] h-[100px] bg-gray-100 rounded-xl overflow-hidden relative flex-shrink-0"
      >
        <Thumbnail
          thumbnail={item.thumbnail ?? item.variant?.product?.thumbnail}
          images={item.variant?.product?.images}
          size="square"
          className="absolute inset-0 w-full h-full p-0 shadow-none border-none rounded-none [&_img]:!object-cover [&_img]:!object-center"
        />
      </LocalizedClientLink>

      {/* Item Details */}
      <div className="flex flex-col flex-1 justify-between min-w-0">
        <div>
          <div className="flex items-start justify-between mb-1">
            <LocalizedClientLink
              href={`/products/${item.variant?.product?.handle}`}
              onClick={close}
            >
              <h3 className="text-[15px] font-medium text-gray-900 hover:text-gray-600 leading-tight truncate pr-4 transition-colors">
                {item.title}
              </h3>
            </LocalizedClientLink>
            <DeleteButton
              id={item.id}
              className="text-gray-400 transition-colors -mt-1 -mr-1 p-1 hover:text-[#e11d48]"
            />
          </div>
          <LineItemOptions
            variant={item.variant}
            className="text-[13px] text-gray-500 mb-2"
          />
          <LineItemAddons metadata={item.metadata} currencyCode={currency_code || undefined} />
          {qtyError && <p className="text-xs text-rose-600 mt-1" role="alert">{qtyError}</p>}
        </div>

        {/* Price & Quantity */}
        <div className="flex flex-col-reverse sm:flex-row items-start sm:items-center justify-between mt-auto gap-2 sm:gap-0">
          {/* Price (dimmed until the server confirms the new total) */}
          <div className={`flex items-center gap-2 text-[14px] transition-opacity ${isPending || optimisticQty !== item.quantity ? "opacity-50" : ""}`}>
            {hasReducedPrice ? (
              <>
                <span className="text-gray-500 line-through relative">
                  {formatPrice(originalPrice)}
                </span>
                <span className="text-[#e11d48] font-medium">
                  {formatPrice(currentPrice)}
                </span>
              </>
            ) : (
              <span className="text-bold font-medium">
                {formatPrice(currentPrice)}
              </span>
            )}
          </div>

          {/* Quantity Pill */}
          <div className="flex items-center justify-between bg-white border border-gray-200 rounded-full px-1 py-1 w-[90px] shadow-sm">
            <button
              onClick={() => changeQuantity(optimisticQty - 1)}
              aria-label="Decrease quantity"
              className="tap tap-sm w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500 hover:text-bold transition-all disabled:opacity-40"
              disabled={optimisticQty <= 1}
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
            <span className="text-[13px] font-bold text-gray-900 w-5 text-center select-none">
              {optimisticQty}
            </span>
            <button
              onClick={() => changeQuantity(optimisticQty + 1)}
              aria-label="Increase quantity"
              className="tap tap-sm w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500 hover:text-bold transition-all disabled:opacity-40"
              disabled={optimisticQty >= 20}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
