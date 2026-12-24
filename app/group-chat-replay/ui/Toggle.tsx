'use client'

import { useLayoutEffect, useRef, useState } from 'react'

// A row of choices with one highlight, which slides over to whichever is picked.
export function Toggle<Value extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: Value
  onChange: (value: Value) => void
  options: Array<{ value: Value; label: string }>
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [mark, setMark] = useState<{ width: number; height: number; clipPath: string } | null>(null)

  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return
    const measure = () => {
      const buttons = [...row.querySelectorAll('button')]
      const picked = buttons.find((button) => button.classList.contains('is-active'))
      if (!picked?.offsetWidth) return setMark(null)
      const width = Math.max(...buttons.map((button) => button.offsetLeft + button.offsetWidth))
      const height = Math.max(...buttons.map((button) => button.offsetTop + button.offsetHeight))
      const right = width - picked.offsetLeft - picked.offsetWidth
      const bottom = height - picked.offsetTop - picked.offsetHeight
      const clipPath = `inset(${picked.offsetTop}px ${right}px ${bottom}px ${picked.offsetLeft}px round 22px)`
      setMark((current) =>
        current?.width === width && current.height === height && current.clipPath === clipPath
          ? current
          : { width, height, clipPath }
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    row.querySelectorAll('button').forEach((button) => observer.observe(button))
    return () => observer.disconnect()
  }, [value, options])

  return (
    <div
      className={`gcw-toggle ${mark ? 'is-marked' : ''}`}
      role="tablist"
      aria-label={label}
      ref={rowRef}
    >
      {mark && <i className="gcw-toggle-mark" style={mark} aria-hidden="true" />}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className={option.value === value ? 'is-active' : ''}
          data-label={option.label}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
