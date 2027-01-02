import { useEffect, useRef } from 'react'
import { Crowd } from '../fx/crowd'
import * as eating from '../game/jobs/eating'
import { useFrame, useGame } from './runner'

/** Whoever's visiting, on the page with everything else and behind anything that's in front of it. */
export const Visitors = () => {
  const box = useRef<HTMLDivElement>(null)
  const crowd = useRef<Crowd>(null)
  const page = useGame((now) => now.care().page)
  const type = useGame((now) => now.care().type)
  // Nobody's counted one by one after a while. There are just more of them.
  const many = useGame((now) => {
    const { state, rates, small } = now
    if (state.stage !== 'site' || now.zoom()) return 0
    const come =
      Math.min(state.owned.photo ?? 0, 5) +
      Math.floor(Math.log10(Math.max(1, rates.perSecond)) * 1.7)
    return Math.min(small ? 8 : 18, come)
  })
  // They're on the page as well, so they don't get left standing about on the hills.
  const gone = useGame((now) => now.zoom() > 0)
  // When everything's going quicker, so are they. They've got a clock of their own for it.
  const clock = useRef(0)
  const quick = useGame((now) => (eating.on(now, 'carrot') ? 3 : 1))
  const wake = useFrame((dt) => {
    clock.current += dt * 1000 * quick
    return (crowd.current?.step(clock.current, many) ?? Infinity) / quick
  })
  useEffect(() => {
    const site = box.current?.parentElement?.querySelector('.site')
    if (!box.current || !site) return
    const made = new Crowd(box.current, site)
    crowd.current = made
    return () => made.empty()
  }, [])
  useEffect(() => {
    crowd.current?.wear(page)
    if (gone) crowd.current?.empty()
    wake()
  }, [page, gone, many, wake])
  return <div className="visitors" ref={box} data-type={type} aria-hidden />
}
