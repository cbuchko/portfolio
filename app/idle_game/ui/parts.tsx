import type { ReactNode } from 'react'
import { goods, photo, type Who } from '../fx/photos'
import { BRANDS } from '../game/brands'
import { SHOTS } from '../game/shots'
import { useGame } from './runner'

/** How many dots across a photo of him is, the better it has been looked after. */
export const SHARP = [0, 14, 26, 52, 320]
export const useSharp = () => SHARP[useGame((game) => game.care().photo)]

/** `name` is what it's drawn under in fx/photos. Everything is a photo, so everything is this. */
export const Photo = ({
  name,
  sharp = SHARP[4],
  alt = '',
  className,
}: {
  name: string
  sharp?: number
  alt?: string
  className?: string
}) => (
  // eslint-disable-next-line @next/next/no-img-element -- it is drawn in the browser, there is nothing to optimize
  <img
    className={className ? `photo ${className}` : 'photo'}
    src={photo(name, sharp)}
    data-rough={sharp < 100 || undefined}
    width={100}
    height={125}
    alt={alt}
    draggable={false}
  />
)

export const Shot = ({ index, sharp }: { index: number; sharp?: number }) => (
  <Photo name={`shot/${index}`} sharp={sharp} alt={SHOTS[index].title} />
)

export const Goods = ({ index, name }: { index: number; name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser too
  <img className="goods" src={goods(index)} width={100} height={100} alt={name} draggable={false} />
)

/** A real company's real logo. Its name does if that won't load. */
export const Logo = ({ brand }: { brand: number }) => {
  const domain = BRANDS[brand]
  const link = `https://img.logo.dev/${domain}?token=pk_c7WqEA3OQN-C8z6J2BB-QQ&format=png`
  return (
    <span className="logo" title={domain}>
      <i>{domain[0].toUpperCase()}</i>
      {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the logo service at the right size */}
      <img
        src={link}
        width={48}
        height={48}
        alt={domain}
        draggable={false}
        onError={({ currentTarget }) => {
          currentTarget.hidden = true
        }}
      />
    </span>
  )
}

/** What a job pays right now, on the thing itself. */
export const Worth = ({ children }: { children: ReactNode }) => (
  <strong className="worth">{children}</strong>
)

export const Mod = ({
  id,
  title,
  helper,
  hint,
  worth,
  alert,
  children,
}: {
  id: string
  title: string
  /** Whoever has been hired to look after it. */
  helper?: { who: Who | 'hands'; does: string } | false
  hint?: string | false
  worth?: ReactNode
  alert?: boolean
  children: ReactNode
}) => (
  <section id={id} className={`mod mod-${id}`} data-alert={alert || undefined}>
    <header>
      <h2>{title}</h2>
      {worth}
    </header>
    {hint && <p className="mod-hint">{hint}</p>}
    <div className="mod-body">{children}</div>
    {helper && (
      <p className="helper">
        <Photo name={helper.who} sharp={90} /> {helper.does}
      </p>
    )}
  </section>
)
