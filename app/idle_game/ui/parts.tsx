import type { ReactNode } from 'react'
import { spriteLink, type SpriteName } from '../fx/sprites'
import type { Topic } from '../game/types'

/** What each thing there is to post looks like. */
export const topicSprite = (topic: Topic): SpriteName => (topic === 'bug' ? 'bug0' : topic)

export const Sprite = ({ name, size = 24 }: { name: SpriteName; size?: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- it is drawn in the browser, there is nothing to optimize
  <img
    className="pc-sprite"
    src={spriteLink(name)}
    width={size}
    height={size}
    alt=""
    draggable={false}
  />
)

export const Mod = ({
  id,
  title,
  tag,
  hint,
  alert,
  children,
}: {
  id: string
  title: string
  tag?: ReactNode
  hint?: string | false
  alert?: boolean
  children: ReactNode
}) => (
  <section id={id} className={`mod mod-${id}`} data-alert={alert || undefined}>
    <header>
      <h2>{title}</h2>
      {tag && <span className="mod-tag">{tag}</span>}
    </header>
    {hint && <p className="mod-hint">{hint}</p>}
    <div className="mod-body">{children}</div>
  </section>
)
