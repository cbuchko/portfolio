/** How busy one server has been lately, the way anybody who looks after servers would see it. */
export const HISTORY = 46

export const drawLoad = (
  canvas: HTMLCanvasElement,
  history: number[],
  busy: number,
  { ink, faint, alarm }: { ink: string; faint: string; alarm: string }
) => {
  const ratio = Math.min(devicePixelRatio || 1, 2)
  const width = Math.round(canvas.clientWidth * ratio)
  const height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const pen = canvas.getContext('2d')
  if (!pen) return
  pen.clearRect(0, 0, width, height)
  const y = (load: number) => height - load * (height - 2 * ratio) - ratio
  pen.strokeStyle = faint
  pen.lineWidth = ratio
  pen.setLineDash([3 * ratio, 3 * ratio])
  pen.beginPath()
  pen.moveTo(0, y(busy))
  pen.lineTo(width, y(busy))
  pen.stroke()
  pen.setLineDash([])
  const step = width / (HISTORY - 1)
  const start = width - (history.length - 1) * step
  pen.beginPath()
  history.forEach((load, index) => pen.lineTo(start + index * step, y(load)))
  const now = history[history.length - 1] ?? 0
  const colour = now > busy ? alarm : ink
  pen.strokeStyle = colour
  pen.lineWidth = 2 * ratio
  pen.lineJoin = 'round'
  pen.stroke()
  pen.lineTo(width, height)
  pen.lineTo(start, height)
  pen.closePath()
  pen.globalAlpha = 0.18
  pen.fillStyle = colour
  pen.fill()
  pen.globalAlpha = 1
}
