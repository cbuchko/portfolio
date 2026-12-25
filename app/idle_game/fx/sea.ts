/** 300×200's photo. A sea at the end of the day, in the few colours an old picture would have. */
export const drawSea = (canvas: HTMLCanvasElement) => {
  const { width, height } = canvas
  const pen = canvas.getContext('2d')!
  const image = pen.createImageData(width, height)
  const colours = [
    [24, 32, 58],
    [44, 66, 104],
    [78, 110, 146],
    [140, 158, 176],
    [226, 178, 150],
    [247, 214, 170],
    [255, 240, 208],
  ]
  // The order dots get filled in.
  const order = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  const horizon = Math.round(height * 0.46)
  const sun = { x: width * 0.66, y: horizon - 13 }
  const wave = (x: number, y: number) => {
    const deep = (y - horizon) / (height - horizon)
    const small = 1 + deep * 9
    return (
      Math.sin(x / (3.1 * small) + Math.sin(y * 0.9) * 2.2 + y * 1.7) * 0.5 +
      Math.sin(x / (7.3 * small) - y * 2.3 + Math.cos(x / 41) * 1.4) * 0.5
    )
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const away = Math.hypot(x - sun.x, (y - sun.y) * 1.15)
      let light: number
      if (y < horizon) {
        light = 0.44 + (y / horizon) * 0.32 + Math.exp(-away / 46) * 0.42
        light += Math.sin(x / 38 + y / 7 + Math.sin(x / 17)) * 0.028 * (1 - y / horizon) * 3
        if (away < 11) light = 1.1
      } else {
        const deep = (y - horizon) / (height - horizon)
        light = 0.42 - deep * 0.32 + wave(x, y) * (0.05 + deep * 0.08)
        const path = Math.exp(-(((x - sun.x) / (9 + deep * 46)) ** 2))
        light += path * (0.24 + Math.max(0, wave(x * 1.4, y)) * 0.62)
      }
      const place = Math.max(0, Math.min(0.9999, light)) * (colours.length - 1)
      const base = Math.floor(place)
      const dot = (order[(y % 4) * 4 + (x % 4)] + 0.5) / 16
      const colour = colours[Math.min(colours.length - 1, base + (place - base > dot ? 1 : 0))]
      const at = (y * width + x) * 4
      image.data.set([...colour, 255], at)
    }
  pen.putImageData(image, 0, 0)
}
