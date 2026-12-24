'use client'

import { CSSProperties, useRef, useState } from 'react'
import { Avatar } from './Avatar'
import { colorChoices, EYES, Look } from './people'
import { Toggle } from './Toggle'

type Tab = 'color' | 'eyes'
const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'color', label: 'Colour' },
  { value: 'eyes', label: 'Eyes' },
]

// A chat's name goes on two lines past this many letters.
const LONG_TITLE = 24

// Everyone lined up under the chat's name, the way the recap opens. Picking someone puts them in
// the dock below, where their name, colour and eyes change.
export function CastPage({
  participants,
  names,
  looks,
  title,
  compact,
  onTitle,
  onName,
  onLooks,
  onNext,
  onBack,
}: {
  // You first.
  participants: string[]
  names: Record<string, string>
  looks: Record<string, Look>
  title: string
  compact?: boolean
  onTitle: (title: string) => void
  onName: (participant: string, name: string) => void
  onLooks: (changed: Record<string, Look>) => void
  onNext: () => void
  onBack: () => void
}) {
  const [picked, setPicked] = useState(participants[0])
  const [tab, setTab] = useState<Tab>('color')
  const [missing, setMissing] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const facesRef = useRef<HTMLDivElement>(null)

  const labelOf = (participant: string) => (participant === 'Me' ? 'You' : participant)
  const shownName = (participant: string) => names[participant]?.trim() || labelOf(participant)
  const look = looks[picked]
  const original = labelOf(picked)
  const colors = colorChoices(participants.length)
  const ownerOf = (color: string) => participants.find((name) => looks[name].color === color)

  const pick = (participant: string) => {
    setPicked(participant)
    // On a phone this would throw the keyboard up over everyone.
    if (window.matchMedia('(pointer: fine)').matches) {
      requestAnimationFrame(() => nameRef.current?.select())
    }
  }

  // A colour somebody already has is a trade, so no two people ever match.
  const wear = (color: string) => {
    const owner = ownerOf(color)
    onLooks({
      [picked]: { ...look, color },
      ...(owner && owner !== picked ? { [owner]: { ...looks[owner], color: look.color } } : {}),
    })
  }

  const nameless = participants.includes('Me') && !names.Me?.trim()
  const wrong = missing && nameless

  const next = () => {
    if (nameless) {
      setMissing(true)
      setPicked('Me')
      facesRef.current?.scrollTo({ top: 0 })
      requestAnimationFrame(() => nameRef.current?.focus())
      return
    }
    onNext()
  }

  return (
    <main className="gcw-step gcw-crew">
      <div className="gcw-crew-head">
        <textarea
          className="gcw-crew-title"
          rows={title.length > LONG_TITLE ? 2 : 1}
          value={title}
          aria-label="Name of the chat"
          placeholder="Name the chat"
          style={
            {
              '--letters': Math.max(
                12,
                title.length > LONG_TITLE ? title.length * 0.62 : title.length
              ),
            } as CSSProperties
          }
          onChange={(event) => onTitle(event.target.value.replace(/\n/g, ' '))}
        />
        <p className="gcw-body">Tap a face to rename someone or change their look</p>
      </div>

      <div
        className={`gcw-crew-faces ${participants.length > 24 ? 'is-many' : ''}`}
        ref={facesRef}
        role="group"
        aria-label="Everyone in the chat"
      >
        {participants.map((participant) => (
          <button
            key={participant}
            type="button"
            className={wrong && participant === 'Me' ? 'is-wrong' : undefined}
            aria-pressed={participant === picked}
            onClick={() => pick(participant)}
          >
            <Avatar look={looks[participant]} />
            <span>{shownName(participant)}</span>
          </button>
        ))}
      </div>

      <form
        className="gcw-crew-dock"
        style={{ '--person': look.color } as CSSProperties}
        onSubmit={(event) => {
          event.preventDefault()
          // Enter goes down the line, so a chat full of phone numbers is quick to get through.
          const after = participants[participants.indexOf(picked) + 1]
          if (after) pick(after)
          else nameRef.current?.blur()
        }}
      >
        <div className="gcw-crew-who">
          <Avatar look={look} />
          <div>
            <input
              ref={nameRef}
              value={names[picked] ?? ''}
              aria-label={`Name for ${original}`}
              placeholder={picked === 'Me' ? 'Your name' : original}
              autoComplete="off"
              enterKeyHint="next"
              aria-invalid={wrong && picked === 'Me'}
              aria-describedby="gcw-crew-note"
              onChange={(event) => onName(picked, event.target.value)}
            />
            <p id="gcw-crew-note" className={wrong && picked === 'Me' ? 'is-wrong' : undefined}>
              {picked === 'Me'
                ? wrong
                  ? 'Type your name here first'
                  : 'This one is you'
                : shownName(picked) !== original
                  ? `Was ${original}`
                  : ''}
            </p>
          </div>
        </div>

        {compact && <Toggle label="What to change" value={tab} onChange={setTab} options={TABS} />}

        {(!compact || tab === 'color') && (
          <div className="gcw-crew-choices" role="group" aria-label="Colour">
            {colors.map((color, index) => {
              const owner = ownerOf(color)
              const taken = owner && owner !== picked
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`Colour ${index + 1}${taken ? `, trade with ${shownName(owner)}` : ''}`}
                  aria-pressed={look.color === color}
                  onClick={() => wear(color)}
                >
                  <Avatar look={{ ...look, color }} size="small" />
                </button>
              )
            })}
          </div>
        )}
        {(!compact || tab === 'eyes') && (
          <div className="gcw-crew-choices is-eyes" role="group" aria-label="Eyes">
            {EYES.map((_, eyes) => (
              <button
                key={eyes}
                type="button"
                aria-label={`Eyes ${eyes + 1}`}
                aria-pressed={look.eyes === eyes}
                onClick={() => onLooks({ [picked]: { ...look, eyes } })}
              >
                <Avatar look={{ ...look, eyes }} size="small" />
              </button>
            ))}
          </div>
        )}
      </form>

      {wrong && (
        <p className="gcw-error gcw-crew-error" role="alert">
          You haven’t added your own name yet
        </p>
      )}
      <div className="gcw-step-foot">
        <button type="button" className="gcw-btn gcw-btn-secondary" onClick={onBack}>
          Back
        </button>
        <button type="button" className="gcw-btn" onClick={next}>
          That’s everyone
        </button>
      </div>
    </main>
  )
}
