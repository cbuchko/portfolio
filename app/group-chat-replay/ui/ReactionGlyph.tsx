'use client'

import { useId, type ReactNode } from 'react'
import { isLaughedTapback, reactionGlyph } from '../stats/reactions'

const HA_HA_H =
  'M 30.47 145.80 Q 20.61 145.80 15.19 140.14 Q 9.77 134.47 9.77 124.12 L 9.77 21.68 Q 9.77 11.23 15.19 5.62 Q 20.61 0.00 30.47 0.00 Q 40.33 0.00 45.75 5.62 Q 51.17 11.23 51.17 21.68 L 51.17 55.96 L 100.78 55.96 L 100.78 21.68 Q 100.78 11.23 106.20 5.62 Q 111.62 0.00 121.48 0.00 Q 131.35 0.00 136.77 5.62 Q 142.19 11.23 142.19 21.68 L 142.19 124.12 Q 142.19 134.47 136.77 140.14 Q 131.35 145.80 121.48 145.80 Q 111.62 145.80 106.20 140.14 Q 100.78 134.47 100.78 124.12 L 100.78 88.87 L 51.17 88.87 L 51.17 124.12 Q 51.17 134.47 45.75 140.14 Q 40.33 145.80 30.47 145.80 Z'

const HA_HA_A =
  'M 27.93 145.80 Q 18.07 145.80 12.45 140.48 Q 6.84 135.16 6.84 125.78 Q 6.84 119.82 9.77 111.91 L 41.31 24.81 Q 45.90 12.01 53.81 6.01 Q 61.72 0.00 74.12 0.00 Q 87.40 0.00 95.46 5.86 Q 103.52 11.72 108.30 24.81 L 140.14 111.91 Q 142.87 119.43 142.87 125.68 Q 142.87 134.47 137.01 140.14 Q 131.15 145.80 122.17 145.80 Q 112.99 145.80 107.86 141.31 Q 102.73 136.82 100.10 126.56 L 97.66 116.99 L 51.76 116.99 L 49.32 125.88 Q 46.39 136.52 41.36 141.16 Q 36.33 145.80 27.93 145.80 Z M 59.57 86.13 L 88.96 86.13 L 74.32 34.96 L 73.54 34.96 Z'

const HA_HA_TRACKING = -11
const HA_HA_GAP = 5
const HA_HA_LETTER_H = 145.8
const HA_HA_ROW_W = 151.953125 + HA_HA_TRACKING + 149.8046875
const HA_HA_CONTENT_H = HA_HA_LETTER_H * 2 + HA_HA_GAP
const HA_HA_PAD = 22
const HA_HA_SIZE = Math.max(HA_HA_ROW_W, HA_HA_CONTENT_H) + HA_HA_PAD * 2
const HA_HA_OX = (HA_HA_SIZE - HA_HA_ROW_W) / 2
const HA_HA_OY = (HA_HA_SIZE - HA_HA_CONTENT_H) / 2

const HEART_PATH =
  'M40 64.2C29.6 57.4 12.8 47.2 12.8 32.4C12.8 22.4 19.6 15.6 27.6 15.6C32.8 15.6 36.6 19.4 40 24.8C43.4 19.4 47.2 15.6 52.4 15.6C60.4 15.6 67.2 22.4 67.2 32.4C67.2 47.2 50.4 57.4 40 64.2Z'

const BANG_LEFT =
  'M31.6 14.6c2.9-.4 5.3 1.6 5.6 4.6l1.4 26.2c.3 3-1.8 5.5-4.7 5.8-2.9.3-5.3-1.6-5.6-4.6L26.9 20.4c-.3-3 1.8-5.4 4.7-5.8Z'
const BANG_RIGHT =
  'M49.2 7.2c3-.4 5.6 1.6 5.9 4.7l1.8 31.2c.3 3.1-1.9 5.7-4.9 6-3 .3-5.6-1.7-5.9-4.7L44.3 13.2c-.3-3.1 1.9-5.6 4.9-6Z'

const QUESTION_PATH =
  'M40.2 7.6c7.4 0 13.2 5.2 13.2 12.8 0 5.6-2.8 8.8-7.2 11.8-3.1 2.1-4.5 3.7-4.5 6.6v1.8c0 2.1-1.6 3.7-3.7 3.7s-3.7-1.6-3.7-3.7v-2.2c0-5.6 2.8-8.5 6.8-11.2 2.9-2 4.5-3.6 4.5-6.5 0-3.4-2.4-5.7-5.8-5.7-3.1 0-5.4 1.7-6.4 4.5-.7 1.9-2.4 3-4.3 3-2.4 0-4.1-1.9-3.6-4.3C27.2 12.2 32.8 7.6 40.2 7.6Z'

function HaHaRow({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d={HA_HA_H} />
      <path d={HA_HA_A} transform={`translate(${151.953125 + HA_HA_TRACKING} 0)`} />
    </g>
  )
}

function HaHaStack() {
  return (
    <>
      <HaHaRow y={0} />
      <HaHaRow y={HA_HA_LETTER_H + HA_HA_GAP} />
    </>
  )
}

function HaHaGlyph() {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="gcw-haha gcw-tapback-svg" viewBox={`0 0 ${HA_HA_SIZE} ${HA_HA_SIZE}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fc9ff" />
          <stop offset="0.55" stopColor="#0aa6ff" />
          <stop offset="1" stopColor="#0090f5" />
        </linearGradient>
        <linearGradient id={`${id}-hi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.22" stopColor="#dff7ff" stopOpacity="0.18" />
          <stop offset="0.48" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={`translate(${HA_HA_OX} ${HA_HA_OY})`}>
        <g fill="#0074c4" fillRule="evenodd" transform="translate(0 2.2)" opacity="0.3">
          <HaHaStack />
        </g>
        <g fill={`url(#${id}-fill)`} fillRule="evenodd">
          <HaHaStack />
        </g>
        <g fill={`url(#${id}-hi)`} fillRule="evenodd">
          <HaHaStack />
        </g>
      </g>
    </svg>
  )
}

function GlossTapback({
  shadow,
  stops,
  highlight,
  shade,
  children,
}: {
  shadow: string
  stops: Array<[string, string]>
  highlight: { cx: number; cy: number; r: number }
  shade?: { x1: number; x2: number; color: string }
  children: ReactNode
}) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="gcw-tapback-svg" viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} gradientUnits="userSpaceOnUse" x1="40" y1="8" x2="40" y2="76">
          {stops.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
        <radialGradient
          id={`${id}-hi`}
          gradientUnits="userSpaceOnUse"
          cx={highlight.cx}
          cy={highlight.cy}
          r={highlight.r}
        >
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {shade ? (
          <linearGradient id={`${id}-shade`} gradientUnits="userSpaceOnUse" x1={shade.x1} y1="40" x2={shade.x2} y2="40">
            <stop offset="0" stopColor={shade.color} stopOpacity="0" />
            <stop offset="0.7" stopColor={shade.color} stopOpacity="0" />
            <stop offset="1" stopColor={shade.color} stopOpacity="0.28" />
          </linearGradient>
        ) : null}
      </defs>
      <g fill={shadow} opacity="0.24" transform="translate(0 1.4)">
        {children}
      </g>
      <g fill={`url(#${id}-fill)`}>{children}</g>
      <g fill={`url(#${id}-hi)`}>{children}</g>
      {shade ? <g fill={`url(#${id}-shade)`}>{children}</g> : null}
    </svg>
  )
}

function HeartGlyph() {
  return (
    <GlossTapback
      shadow="#c42d72"
      stops={[
        ['0', '#ffd0e6'],
        ['0.28', '#ff8ec0'],
        ['0.7', '#ff4f9a'],
        ['1', '#ef2f86'],
      ]}
      highlight={{ cx: 28, cy: 24, r: 18 }}
      shade={{ x1: 18, x2: 66, color: '#b01662' }}
    >
      <path d={HEART_PATH} />
    </GlossTapback>
  )
}

function EmphasizeGlyph() {
  return (
    <GlossTapback
      shadow="#b32228"
      stops={[
        ['0', '#ffd0bc'],
        ['0.35', '#ff8a68'],
        ['0.75', '#ff4d3a'],
        ['1', '#ef2c30'],
      ]}
      highlight={{ cx: 30, cy: 16, r: 22 }}
    >
      <path d={BANG_LEFT} />
      <path d={BANG_RIGHT} />
      <ellipse cx="33.2" cy="61.6" rx="4.3" ry="5.2" />
      <ellipse cx="49.8" cy="64.2" rx="4.5" ry="5.4" />
    </GlossTapback>
  )
}

function QuestionGlyph() {
  return (
    <GlossTapback
      shadow="#4e3eae"
      stops={[
        ['0', '#e4d4ff'],
        ['0.35', '#b898ff'],
        ['0.75', '#8a6cf0'],
        ['1', '#6f54dc'],
      ]}
      highlight={{ cx: 34, cy: 16, r: 20 }}
    >
      <path d={QUESTION_PATH} />
      <ellipse cx="38.2" cy="67.2" rx="4.6" ry="5.4" />
    </GlossTapback>
  )
}

export function ReactionGlyph({ value }: { value: string }) {
  const key = value.trim().toLowerCase()
  if (key === 'loved') return <HeartGlyph />
  if (isLaughedTapback(value)) return <HaHaGlyph />
  if (key === 'emphasized') return <EmphasizeGlyph />
  if (key === 'questioned') return <QuestionGlyph />
  return <>{reactionGlyph(value)}</>
}
