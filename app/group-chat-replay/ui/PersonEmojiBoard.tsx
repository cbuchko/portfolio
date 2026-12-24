'use client'

import { PersonEmojis } from '../stats/types'
import { Avatar } from './Avatar'
import { useLook } from './people'

type PersonEmojiBoardProps = {
  people: PersonEmojis[]
  selectedPerson: string
  selectedEmoji: string
  onSelect: (person: string, emoji: string) => void
}

// Past this many, the rows stop shrinking and the list scrolls.
const MOST_AT_ONCE = 14

export function PersonEmojiBoard({
  people,
  selectedPerson,
  selectedEmoji,
  onSelect,
}: PersonEmojiBoardProps) {
  const lookOf = useLook()
  return (
    <div
      className={`gcw-emoji-people ${people.length > MOST_AT_ONCE ? 'is-many' : ''}`}
      role="list"
      aria-label="Favourite emoji by person"
      style={{ ['--people' as string]: people.length }}
    >
      {people.map((person) => (
        <article
          key={person.name}
          className={`gcw-emoji-person ${selectedPerson === person.name ? 'is-active' : ''}`}
          role="listitem"
        >
          <h3>
            <Avatar look={lookOf(person.name)} size="tiny" />
            {person.name}
          </h3>
          {person.emojis.length ? (
            <div className="gcw-emoji-person-row">
              {person.emojis.map((emoji) => {
                const active = selectedPerson === person.name && selectedEmoji === emoji.label
                return (
                  <button
                    key={emoji.label}
                    type="button"
                    className={`gcw-emoji ${active ? 'is-active' : ''}`}
                    style={{
                      background: `rgba(255, 79, 163, ${0.12 + Math.min(1, emoji.count / (person.emojis[0]?.count || 1)) * 0.5})`,
                    }}
                    onClick={() => onSelect(person.name, emoji.label)}
                    aria-pressed={active}
                    aria-label={`${person.name} used ${emoji.label} ${emoji.count.toLocaleString()} ${
                      emoji.count === 1 ? 'time' : 'times'
                    }`}
                  >
                    <span>{emoji.label}</span>
                    <small>{emoji.count.toLocaleString()}</small>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="gcw-note">No emoji in their messages</p>
          )}
        </article>
      ))}
    </div>
  )
}
