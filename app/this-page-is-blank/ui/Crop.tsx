import { useCallback } from 'react'
import { cropPicture, goodPicture, type Stage } from '../fx/crops'

/** One of the drawings from the farm, at whatever size it's been given. */
export const Crop = ({
  of: id,
  stage,
  dead = false,
}: {
  of: string
  stage?: Stage
  dead?: boolean
}) => {
  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return
      canvas.width = canvas.height = 144
      const picture = stage === undefined ? goodPicture(id, 144) : cropPicture(id, stage, dead, 144)
      canvas.getContext('2d')!.drawImage(picture, 0, 0)
    },
    [dead, id, stage]
  )
  return <canvas ref={draw} aria-hidden />
}
