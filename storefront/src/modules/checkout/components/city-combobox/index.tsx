"use client"

import { clx } from "@medusajs/ui"
import React, { useEffect, useId, useMemo, useRef, useState } from "react"
import { getTeCities, type TeCity } from "@lib/data/te-cities"
import { certainCity, exactCity, indexCities, normCity, onlyPrefixCity, searchCities, type CityHit } from "./search"

// One fetch per page load, shared by every picker on the page.
let citiesPromise: Promise<TeCity[]> | null = null
function loadCities() {
  if (!citiesPromise) {
    citiesPromise = getTeCities().then((c) => {
      if (!c.length) citiesPromise = null // let a later mount retry
      return c
    })
  }
  return citiesPromise
}

type Props = {
  /** Form field names for the hidden inputs that get submitted. */
  name: string
  idName: string
  value: string
  cityId: number | null
  /** Address line, used to suggest the city before the customer types. */
  addressHint?: string
  onChange: (name: string, cityId: number | null) => void
  onBlur?: () => void
  /** Called after the picked city changes, or once the list is ready. */
  onCommitted?: (kind: "picked" | "ready") => void
  error?: string
  required?: boolean
  label?: string
  "data-testid"?: string
}

/**
 * Delivery city picker. The customer must pick from our cleaned Trans Express
 * list, so every order arrives with a city Trans Express accepts. Search is
 * forgiving: "colombo 5", "havelock", "kurunagala" all find the right place.
 */
export default function CityCombobox({
  name,
  idName,
  value,
  cityId,
  addressHint,
  onChange,
  onBlur,
  onCommitted,
  error,
  required,
  label = "City",
  ...rest
}: Props) {
  const [cities, setCities] = useState<TeCity[] | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  useEffect(() => {
    let alive = true
    loadCities().then((c) => alive && setCities(c))
    return () => {
      alive = false
    }
  }, [])

  const index = useMemo(() => (cities ? indexCities(cities) : []), [cities])
  const ready = index.length > 0

  // The last value this picker set itself. Anything else (a saved address, a
  // cart refresh, browser autofill) is an outside change: link it to the list
  // only on an exact name match, and never keep an id that belongs to a
  // different name. Never auto-pick while the customer is typing.
  const ownValue = useRef<string | null>(null)
  const emit = (n: string, id: number | null) => {
    ownValue.current = n
    onChange(n, id)
  }
  useEffect(() => {
    if (!ready || value === ownValue.current) return
    ownValue.current = value
    const hit = exactCity(index, value)
    if (hit) {
      if (hit.i !== cityId || hit.n !== value) onChange(hit.n, hit.i)
    } else if (cityId) {
      onChange(value, null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, value, cityId])

  const hits: CityHit[] = useMemo(() => (ready && open ? searchCities(index, value) : []), [ready, open, index, value])

  // Suggestions from the address line ("... Maligawatte, Colombo" -> Colombo 10).
  const suggestions: TeCity[] = useMemo(() => {
    if (!ready || cityId || !addressHint || addressHint.length < 6) return []
    const addr = " " + normCity(addressHint) + " "
    const found: { c: TeCity; len: number }[] = []
    for (const it of index) {
      const names = [it.name, ...it.aliases.map((a) => a.norm)].filter((n) => n.length >= 4)
      const m = names.find((n) => addr.includes(" " + n + " "))
      if (m) found.push({ c: it.city, len: m.length })
    }
    return found
      .sort((a, b) => b.len - a.len)
      .slice(0, 3)
      .map((f) => f.c)
  }, [ready, cityId, addressHint, index])

  // Tell the form after the hidden inputs below have updated, so "Place
  // order" re-checks with the new city (a click on the list fires no input
  // event of its own).
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) return
    onCommitted?.("picked")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityId])
  useEffect(() => {
    if (!mounted.current) return
    onCommitted?.("ready")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])
  useEffect(() => {
    mounted.current = true
  }, [])

  const pick = (c: TeCity) => {
    emit(c.n, c.i)
    setOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true)
      return
    }
    if (!hits.length) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((a) => (a + 1) % hits.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => (a - 1 + hits.length) % hits.length)
    } else if (e.key === "Enter" && open) {
      e.preventDefault()
      pick(hits[Math.min(active, hits.length - 1)].city)
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  const handleBlur = () => {
    // Typed the name (or the only city starting with it) without clicking: accept it.
    if (ready && !cityId) {
      const hit = exactCity(index, value) ?? onlyPrefixCity(index, value)
      if (hit) emit(hit.n, hit.i)
    }
    setOpen(false)
    onBlur?.()
  }

  const unpicked = ready && !cityId && !!value.trim() && !open
  const showError = error || (unpicked ? "Pick your city from the list for faster delivery" : undefined)
  // One-tap fixes under an unpicked city ("Did you mean Panadura?").
  const fixes: TeCity[] = useMemo(
    () => (unpicked ? searchCities(index, value, 3).map((h) => h.city) : []),
    [unpicked, index, value]
  )

  return (
    <div className="flex flex-col w-full gap-1.5">
      <label htmlFor={`${name}-search`} className="text-[13px] font-medium text-gray-700 ml-1">
        {label}
        {required && <span className="text-rose-500 ml-1">*</span>}
      </label>
      <div className="relative w-full">
        <input
          ref={inputRef}
          id={`${name}-search`}
          type="text"
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && hits[active] ? `${listId}-${hits[active].city.i}` : undefined}
          aria-invalid={!!showError}
          autoComplete="off"
          spellCheck={false}
          required={required}
          placeholder={ready ? "Start typing your town, e.g. Nugegoda" : "Loading cities…"}
          value={value}
          onChange={(e) => {
            const text = e.target.value
            // Text that can only mean one city is picked straight away. This
            // also covers phone/browser autofill, which never leaves the field.
            const sure = ready ? certainCity(index, text) : null
            if (sure) {
              emit(sure.n, sure.i)
              setOpen(false)
            } else {
              emit(text, null)
              setOpen(true)
            }
            setActive(0)
          }}
          onFocus={() => value && !cityId && setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={onKeyDown}
          className={clx(
            "block w-full h-[44px] md:h-[38px] px-3 pr-9 bg-gray-50 border rounded-lg text-[16px] md:text-[14px] text-gray-900 focus:outline-none focus:ring-1 hover:bg-gray-100 transition-colors duration-200 placeholder:text-gray-400",
            showError
              ? "border-rose-400 focus:ring-rose-400 focus:border-rose-400 bg-rose-50/60"
              : "border-gray-200 focus:ring-black focus:border-black"
          )}
          data-testid={rest["data-testid"]}
        />
        {cityId ? (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600 text-sm" aria-hidden>
            ✓
          </span>
        ) : null}

        {open && value.trim() && ready && (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-30 mt-1 w-full max-h-72 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg py-1"
          >
            {hits.length === 0 ? (
              <li className="px-3 py-2 text-[13px] text-gray-500">No match. Try the nearest main town.</li>
            ) : (
              hits.map((h, idx) => (
                <li
                  key={h.city.i}
                  id={`${listId}-${h.city.i}`}
                  role="option"
                  aria-selected={idx === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => pick(h.city)}
                  className={clx(
                    "px-3 py-2 cursor-pointer text-[14px] text-gray-900",
                    idx === active ? "bg-gray-100" : "bg-white"
                  )}
                >
                  {h.city.n}
                  {h.via && <span className="ml-2 text-[12px] text-gray-500">({h.via})</span>}
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {suggestions.length > 0 && !open && (
        <div className="flex flex-wrap items-center gap-1.5 ml-1">
          <span className="text-[12px] text-gray-500">From your address:</span>
          {suggestions.map((c) => (
            <button
              key={c.i}
              type="button"
              onClick={() => pick(c)}
              className="px-2 py-0.5 rounded-full border border-gray-300 text-[12px] text-gray-800 hover:bg-gray-100"
            >
              {c.n}
            </button>
          ))}
        </div>
      )}

      {fixes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 ml-1">
          <span className="text-[12px] text-gray-600">Did you mean:</span>
          {fixes.map((c) => (
            <button
              key={c.i}
              type="button"
              onClick={() => pick(c)}
              className="px-2.5 py-1 rounded-full border border-gray-900 text-[13px] text-gray-900 bg-white hover:bg-gray-100"
            >
              {c.n}
            </button>
          ))}
        </div>
      )}

      {showError && (
        <p className="text-xs text-rose-500 ml-1 -mt-0.5" role="alert">
          {showError}
        </p>
      )}

      {/* What the form actually submits. */}
      <input type="hidden" name={name} value={value} />
      <input type="hidden" name={idName} value={cityId ?? ""} />
      {/* Only once the list has loaded is a picked city required, so a
          backend hiccup never stops a customer from checking out. */}
      <input type="hidden" name={`${idName}_required`} value={ready ? "1" : ""} />
    </div>
  )
}
