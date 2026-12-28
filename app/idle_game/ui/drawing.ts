import { useCallback, useRef } from 'react'
import { useFrame, useGame, useRunner } from './runner'

/**
 * A canvas that's drawn while it can be seen. `wide` is how many units across it is. To begin with it's
 * drawn as badly as everything else on the page.
 */
export const useDrawing = (
  wide: number,
  draw: (pen: CanvasRenderingContext2D, dt: number, now: number, tall: number) => void
) => {
  const drawn = useRef<HTMLCanvasElement>(null)
  const seen = useRef(false)
  /** How big it is on the page. It's told, so that nobody has to go and measure it. */
  const size = useRef({ wide: 0, tall: 0 })
  const rough = useGame((game) => game.care().me < 3)
  const runner = useRunner()
  const wake = useFrame((dt, now) => {
    const element = drawn.current
    const { wide: clientWidth, tall: clientHeight } = size.current
    if (!element || !seen.current || !clientWidth || runner.rest === Infinity) return Infinity
    const dots = rough ? 200 : Math.min(1200, clientWidth * Math.min(2, devicePixelRatio || 1))
    const scale = Math.round(dots) / wide
    const high = Math.round((dots * clientHeight) / clientWidth)
    if (element.width !== Math.round(dots) || element.height !== high) {
      element.width = Math.round(dots)
      element.height = high
    }
    const pen = element.getContext('2d')!
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    draw(pen, Math.min(0.1, dt), now, high / scale)
    // Thirty a second's plenty for a pond, and it leaves the rest of the computer for somebody else.
    return Math.max(0.033, runner.rest)
  })
  const canvas = useCallback(
    (element: HTMLCanvasElement | null) => {
      drawn.current = element
      if (!element) return
      const watch = new IntersectionObserver((all) => {
        seen.current = all.at(-1)!.isIntersecting
        wake()
      })
      const measure = new ResizeObserver(() => {
        size.current = { wide: element.clientWidth, tall: element.clientHeight }
        wake()
      })
      watch.observe(element)
      measure.observe(element)
      return () => {
        watch.disconnect()
        measure.disconnect()
      }
    },
    [wake]
  )
  return { canvas, rough: rough || undefined }
}

export const useMany = (id: string) => useGame((game) => game.many(id))
export const useHas = (id: string) => useGame((game) => game.shows(id))
