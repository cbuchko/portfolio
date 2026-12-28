import { useLayoutEffect, useRef } from 'react'
import { money } from '../game/numbers'
import * as ads from '../game/jobs/ads'
import { ADS } from '../game/words'
import { Goods } from './parts'
import { useGame, useRunner } from './runner'
import { buttonBox } from './Site'

/** Always the same place for the same one, and never over the dialogue or right on the button. */
const spotFor = (id: number) => {
  const a = Math.sin(id * 78.233) * 43758.5453
  const b = Math.sin(id * 12.9898) * 24634.6345
  return { left: `${2 + (a - Math.floor(a)) * 64}%`, top: `${3 + (b - Math.floor(b)) * 40}%` }
}

const PopUp = ({ id, ad }: { id: number; ad: number }) => {
  const { act } = useRunner()
  const { title, body, button, look } = ADS[ad]
  const age = useGame(({ state }) => state.ads.list.find((one) => one.id === id)?.age ?? 0)
  const worth = useGame((game) => money(ads.pays(game, age)))
  const box = useRef<HTMLDivElement>(null)
  // It can land on anything it likes except the button.
  useLayoutEffect(() => {
    const me = box.current
    const button = buttonBox()
    if (!me || !button) return
    const { left, right, top, bottom, height, width } = me.getBoundingClientRect()
    if (left > button.right || right < button.left || top > button.bottom || bottom < button.top)
      return
    // The page might not be full size, and this is a place on the page.
    const scale = width / me.offsetWidth || 1
    const page = me.parentElement!.getBoundingClientRect().top
    const above = button.top - height - 14
    me.style.top = `${((above > page + 8 ? above : button.bottom + 14) - page) / scale}px`
  }, [])
  const shut = () => act((game) => ads.close(game, id))
  return (
    <div
      ref={box}
      className={`popup popup-${look}`}
      data-ad={id}
      data-ripe={age >= ads.RIPE || undefined}
      data-going={age > ads.GONE - 4 || undefined}
      style={spotFor(id)}
    >
      <p className="popup-bar">
        <span>{title}</span>
        <button onClick={shut} aria-label={`Close it for ${worth}`}>
          <b>{worth}</b> ×
        </button>
      </p>
      <div className="popup-body">
        {look === 'photo' && <Goods index={ad % 12} name="" />}
        <p>{body}</p>
        <button onClick={shut}>{button}</button>
      </div>
    </div>
  )
}

export const PopUps = () => {
  const list = useGame(({ state }) => state.ads.list)
  return (
    <div className="popups">
      {list.map(({ id, ad }) => (
        <PopUp key={id} id={id} ad={ad} />
      ))}
    </div>
  )
}
