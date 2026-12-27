import { makeScene } from './index'
import { makePlain } from './plain'

export { pictureOf } from './giant'
/** The best one this computer can draw. */
export const makeWorld = (canvas: HTMLCanvasElement) => makeScene(canvas) ?? makePlain(canvas)
export type World = ReturnType<typeof makeWorld>
