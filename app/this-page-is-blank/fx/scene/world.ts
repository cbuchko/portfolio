import { makeScene } from './index'
import { makePlain } from './plain'

export { lurch, picturesOf } from './giant'
export { makeProwl } from './prowl'
export { areaOf } from './town'
/** The best one this computer can draw. */
export const makeWorld = (canvas: HTMLCanvasElement) => makeScene(canvas) ?? makePlain(canvas)
export type World = ReturnType<typeof makeWorld>
