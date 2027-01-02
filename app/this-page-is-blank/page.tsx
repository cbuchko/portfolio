import './styles/panel.css'
import './styles/dock.css'
import './styles/boss.css'
import './styles/outside.css'
import './styles/wanted.css'
import './styles/eating.css'
import './styles/cards.css'
import './styles/battle.css'
import './styles/desk.css'
import './styles/site.css'
import './styles/pages.css'
import './styles/cinema.css'
import './styles/button.css'
import './styles/picks.css'
import './styles/big.css'
import { preload } from 'react-dom'
import smudged from './ui/smudge.webp'
import { ThisPageIsBlank } from './ui/ThisPageIsBlank'

export default function Page() {
  // It's on the very first line of the page, so there can't be a gap there.
  preload(smudged.src, { as: 'image' })
  return <ThisPageIsBlank />
}
