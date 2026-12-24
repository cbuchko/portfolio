import { createContext, CSSProperties, useContext } from 'react'

// Everyone keeps one colour and one pair of eyes through the whole recap.
export type Look = { color: string; eyes: number }

const PALETTE = [
  '#ff6b5e',
  '#4cc3ff',
  '#ffd23f',
  '#8f6bff',
  '#3ecf7a',
  '#ff9a3d',
  '#f58ad0',
  '#1fbfae',
  '#b5e048',
  '#5b84ff',
  '#d9b48f',
  '#c9a7ff',
  '#c4553f',
  '#e9e6df',
  '#6f9e62',
  '#8a93a6',
]

// The face itself, a message bubble 40 wide.
export const HEAD = 'M20 0a20 20 0 1 1 0 40H5a5 5 0 0 1-5-5V20A20 20 0 0 1 20 0Z'

// Each eye: x, y, width, height, and how far it turns. 'lid' is half shut.
export type Eye = [x: number, y: number, width: number, height: number, turn: number | 'lid']

export const EYES: Array<[Eye, Eye]> = [
  [[14.5, 18, 3.6, 9.5, 0], [25.5, 18, 3.6, 9.5, 0]],
  [[14, 18.5, 5, 5, 0], [26, 18.5, 5, 5, 0]],
  [[9.5, 18, 3.6, 8.5, 0], [30.5, 18, 3.6, 8.5, 0]],
  [[13, 18, 8, 3.2, 0], [27, 18, 8, 3.2, 0]],
  [[13.5, 18, 6.6, 11, 0], [26.5, 18, 6.6, 11, 0]],
  [[13.5, 18.5, 8, 4.4, 'lid'], [26.5, 18.5, 8, 4.4, 'lid']],
  [[17, 17.5, 3.2, 9.5, 0], [23, 17.5, 3.2, 9.5, 0]],
  [[13, 19.5, 3.6, 6, 0], [26.5, 16.5, 3.6, 12, 0]],
  [[13.5, 18, 8.5, 3.2, 16], [26.5, 18, 8.5, 3.2, -16]],
  [[13.5, 18, 8.5, 3.2, -16], [26.5, 18, 8.5, 3.2, 16]],
  [[15.5, 25, 3.4, 6.5, 0], [24.5, 25, 3.4, 6.5, 0]],
  [[13, 18, 6.6, 6.6, 0], [27.5, 18, 8, 3.2, 0]],
]

const mix = (color: string, other: number, amount: number) =>
  `#${[1, 3, 5]
    .map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * (1 - amount) + other * amount))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`

// Sixteen colours, then lighter and darker versions of them for a very big chat.
const colorAt = (index: number) => {
  const color = PALETTE[index % PALETTE.length]
  const lap = Math.floor(index / PALETTE.length)
  if (!lap) return color
  // Never so dark that the eyes disappear.
  const step = Math.floor((lap - 1) / 2)
  return lap % 2
    ? mix(color, 255, Math.min(0.8, 0.45 + step * 0.17))
    : mix(color, 0, Math.min(0.5, 0.28 + step * 0.12))
}

// Always leaves a few free to swap to.
export const colorChoices = (people: number) =>
  Array.from({ length: Math.ceil((people + 4) / PALETTE.length) * PALETTE.length }, (_, index) =>
    colorAt(index)
  )

export const defaultLooks = (names: string[]): Record<string, Look> =>
  Object.fromEntries(
    names.map((name, index) => [
      name,
      {
        color: colorAt(index),
        // Shifted each time round, so two people never share both a hue and their eyes.
        eyes: (index + Math.floor(index / PALETTE.length)) % EYES.length,
      },
    ])
  )

const NOBODY: Look = { color: '#b7b7c2', eyes: 0 }

export const Looks = createContext<Map<string, Look>>(new Map())

export const useLook = () => {
  const looks = useContext(Looks)
  return (name: string) => looks.get(name) ?? NOBODY
}

// Someone's messages are a dark tint of their colour, picked up from `--person`.
export const usePersonStyle = () => {
  const lookOf = useLook()
  return (name: string) => ({ '--person': lookOf(name).color }) as CSSProperties
}

export const usePersonColor = () => {
  const lookOf = useLook()
  return (name: string) => lookOf(name).color
}

// The ink for the chat's own words, on the phrase and inside joke slides.
export const INKS = [
  '#ff4fa3',
  '#7dd3fc',
  '#fbbf24',
  '#c4b5fd',
  '#86efac',
  '#fda4af',
  '#fdba74',
  '#67e8f9',
]
