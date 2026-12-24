import { CSSProperties, MouseEvent, ReactNode, useState } from 'react'
import { WrappedStats } from '../stats/types'
import { Person } from './Avatar'
import { SaveForLater } from './SaveForLater'
import { PackRecap } from './SaveRecap'

// Everyone in the chat, lined up under the title.
// Past this many, the faces are too small to have names under them.
const CROWD = 24

export const Lineup = ({ names }: { names: string[] }) => (
  <div
    className={`gcw-cast gcw-intro-cast ${names.length > CROWD ? 'is-crowd' : ''}`}
    style={
      {
        '--people': Math.min(names.length, 12),
        '--per-row': Math.min(6, names.length),
        '--rows': Math.ceil(names.length / (names.length > CROWD ? 9 : 6)),
        '--wide-rows': Math.ceil(names.length / (names.length > CROWD ? 16 : 12)),
      } as CSSProperties
    }
  >
    {names.map((name) => (
      <div key={name} className="gcw-cast-seat">
        <Person name={name} unnamed={names.length > CROWD} />
      </div>
    ))}
  </div>
)

const goToNextSlide = (event: MouseEvent<HTMLButtonElement>) => {
  const button = event.currentTarget
  // Left focused, the space bar would press it again from the slides after this one.
  button.blur()
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  button
    .closest('.gcw-section')
    ?.nextElementSibling?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

// The first slide of a recap.
export function IntroSlide({
  title,
  body,
  stats,
  photo,
  onChangePhoto,
  onPackForLater,
  onSaved,
}: {
  title: string
  body?: ReactNode
  stats: WrappedStats
  photo?: string
  // Only when there is another one to pick.
  onChangePhoto?: () => void
  onPackForLater?: PackRecap
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)

  return (
    <section
      id="intro"
      className={`gcw-section gcw-hero ${photo ? 'has-photo' : ''}`}
      style={
        photo
          ? {
              backgroundImage: `linear-gradient(180deg, rgba(8,8,10,0.45), rgba(8,8,10,0.62) 35%, rgba(8,8,10,0.86)), url("${photo}")`,
            }
          : undefined
      }
    >
      <div className="gcw-intro">
        <h1 className={title.length > 32 ? 'is-longest' : title.length > 16 ? 'is-long' : undefined}>
          {title}
        </h1>
        <p className="gcw-body">{body}</p>
        <div className="gcw-intro-pills">
          <span>{stats.participantCount} people</span>
          <span>{stats.messageCount.toLocaleString()} messages</span>
          <span>{stats.photoCount.toLocaleString()} photos</span>
        </div>
        <Lineup names={stats.messagesByPerson.map((person) => person.name)} />
        <div className="gcw-intro-actions">
          <button type="button" className="gcw-btn gcw-btn-big gcw-intro-start" onClick={goToNextSlide}>
            Start the replay
          </button>
          {photo && onChangePhoto && (
            <button
              type="button"
              className="gcw-btn gcw-btn-secondary gcw-btn-big gcw-intro-photo"
              disabled={saving}
              onClick={onChangePhoto}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4.5" width="18" height="15" rx="3" />
                <circle cx="8.5" cy="10" r="1.6" />
                <path d="M4 17.5l5-4 3 2.4 3.5-3.4 4.5 4.2" />
              </svg>
              Change photo
            </button>
          )}
          {onPackForLater && (
            // Saved with the photo it had, so another one means saving it again.
            <SaveForLater
              key={photo}
              pack={onPackForLater}
              onBusy={setSaving}
              onSaved={onSaved}
            />
          )}
        </div>
      </div>
      {/* The button above says the same to a screen reader. */}
      <button
        type="button"
        className="gcw-intro-more"
        onClick={goToNextSlide}
        tabIndex={-1}
        aria-hidden="true"
      >
        <span className="is-scroll">Scroll</span>
        <span className="is-swipe">Swipe up</span>
        <svg viewBox="0 0 24 24">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
    </section>
  )
}
