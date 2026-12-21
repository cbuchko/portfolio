'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

type FilterOption = {
  value: string
  label: string
}

type FilterControlProps = {
  label: string
  value: string
  onChange: (value: string) => void
  options: FilterOption[]
}

function FilterMenu({ label, value, onChange, options }: FilterControlProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selected = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={`gcw-menu ${open ? 'is-open' : ''}`} ref={rootRef}>
      <span className="gcw-menu-label">{label}</span>
      <button
        type="button"
        className="gcw-menu-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9.5 12 15.5 18 9.5" />
        </svg>
      </button>
      {open && (
        <ul className="gcw-menu-list" id={listId} role="listbox" aria-label={label}>
          {options.map((option) => (
            <li key={option.value} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={option.value === value ? 'is-active' : ''}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function FilterControl(props: FilterControlProps) {
  const { label, value, onChange, options } = props
  const hostRef = useRef<HTMLDivElement>(null)
  const sizerRef = useRef<HTMLDivElement>(null)
  const [useMenu, setUseMenu] = useState(false)

  useLayoutEffect(() => {
    const host = hostRef.current
    const sizer = sizerRef.current
    if (!host || !sizer) return
    const check = () => {
      const row = host.parentElement
      const selfOverflow = sizer.scrollWidth > host.clientWidth + 2
      const rowOverflow = Boolean(row && row.scrollWidth > row.clientWidth + 2)
      const siblingCounts = row
        ? [...row.querySelectorAll('.gcw-filter-sizer')].map((node) => node.querySelectorAll('button').length)
        : [options.length]
      const longest = Math.max(...siblingCounts, 0)
      setUseMenu(selfOverflow || (rowOverflow && options.length >= longest))
    }
    check()
    const observer = new ResizeObserver(check)
    observer.observe(host)
    observer.observe(sizer)
    if (host.parentElement) observer.observe(host.parentElement)
    return () => observer.disconnect()
  }, [options])

  return (
    <div className="gcw-filter" ref={hostRef}>
      <div className="gcw-toggle gcw-filter-sizer" ref={sizerRef} aria-hidden="true">
        {options.map((option) => (
          <button key={option.value} type="button" tabIndex={-1}>
            {option.label}
          </button>
        ))}
      </div>
      {useMenu ? (
        <FilterMenu {...props} />
      ) : (
        <div className="gcw-toggle" role="tablist" aria-label={label}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={option.value === value}
              className={option.value === value ? 'is-active' : ''}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
