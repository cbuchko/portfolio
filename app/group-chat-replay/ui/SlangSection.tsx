'use client'

import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatSnippet, SlangStats, WrappedStats } from '../stats/types'
import { Avatar } from './Avatar'
import { useLook } from './people'
import { StorySection } from '../story/slides'
import { Panels } from './Panels'
import { beside, useRemote } from './remote'
import { Toggle } from './Toggle'
import { FitMessages, SectionHead } from './RecapSections'

type Mode = 'words' | 'people'

const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'words', label: 'Words' },
  { value: 'people', label: 'Who says it' },
]

const times = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'time' : 'times'}`

const formatRate = (rate: number) => {
  const value = rate * 100
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)}%`
}

const favouriteWords = (slang: SlangStats | null, name: string) =>
  (slang?.words ?? [])
    .map((item) => ({ word: item.word, count: item.people.find((row) => row.name === name)?.count ?? 0 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)

const NO_MESSAGES: ChatSnippet[] = []

const SMALLEST = 0.5

// As many words as there are, as big as they can be with all of them showing.
const useAllFit = (words: unknown[], shown: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box || !shown) return
    const fit = () => {
      const items = [...box.children] as HTMLElement[]
      items.forEach((item) => (item.hidden = false))
      const over = () => box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1
      let scale = 1
      box.style.setProperty('--fit', '1')
      while (scale > SMALLEST && over()) {
        scale -= 0.04
        box.style.setProperty('--fit', scale.toFixed(2))
      }
      // On the tiniest screens, the least used ones make way.
      for (let last = items.length - 1; last > 2 && over(); last -= 1) items[last].hidden = true
    }
    fit()
    void document.fonts?.ready.then(fit)
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [words, shown])
  return ref
}

const examplesByPerson = (slang: SlangStats | null) => {
  const byPerson: Record<string, ChatSnippet[]> = {}
  const seen = new Set<string>()
  slang?.words.forEach((item) =>
    item.examples.forEach((example) => {
      if (seen.has(example.id)) return
      seen.add(example.id)
      byPerson[example.sender] = [...(byPerson[example.sender] ?? []), example]
    })
  )
  return byPerson
}

export const SlangSection = memo(function SlangSection({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const lookOf = useLook()
  const [mode, setMode] = useState<Mode>('words')
  const [pickedWord, setPickedWord] = useState('')
  const [pickedPerson, setPickedPerson] = useState('')
  const words = useMemo(() => (stats.slang?.words ?? []).slice(0, compact ? 20 : 32), [stats.slang, compact])
  const byPerson = useMemo(() => examplesByPerson(stats.slang), [stats.slang])
  const people = (stats.slang?.people ?? []).filter((person) => person.count > 0)

  const word = words.find((item) => item.word === pickedWord) ?? words[0]
  const person = people.find((item) => item.name === pickedPerson) ?? people[0]
  const showPeople = mode === 'people' && Boolean(person)

  const personWords = showPeople ? favouriteWords(stats.slang, person.name) : []
  const choices = useMemo(
    () => [
      ...words.map((item) => `word\n${item.word}`),
      ...(stats.slang?.people ?? []).filter((item) => item.count > 0).map((item) => `person\n${item.name}`),
    ],
    [words, stats.slang]
  )
  const showChoice = useCallback(
    (choice: string) => {
      const [kind, name] = choice.split('\n')
      return (
        <FitMessages
          messages={(kind === 'person' ? byPerson[name] : words.find((item) => item.word === name)?.examples) ?? NO_MESSAGES}
          photoUrls={photoUrls}
          photosExpected={photosExpected}
          compact={compact}
          preserveOrder
        />
      )
    },
    [byPerson, words, photoUrls, photosExpected, compact]
  )

  useRemote(section.id, {
    step: (direction) => {
      const next = people.length > 1 && beside(MODES.map((item) => item.value), mode, direction)
      if (next) setMode(next)
      return Boolean(next)
    },
  })

  const wordsRef = useAllFit(words, !showPeople)

  if (!word) return <SectionHead section={section} />

  const most = Math.max(...words.map((item) => item.count))
  const topRate = people[0]?.rate || 1

  return (
    <>
      <SectionHead section={section} />
      {people.length > 1 && (
        <Toggle label="Slang view" value={mode} onChange={setMode} options={MODES} />
      )}
      <div className="gcw-slang">
        {showPeople ? (
          <div className="gcw-slang-people">
            {people.map((item) => (
              <button
                key={item.name}
                type="button"
                className={item.name === person.name ? 'is-active' : ''}
                aria-pressed={item.name === person.name}
                onClick={() => setPickedPerson(item.name)}
              >
                <Avatar look={lookOf(item.name)} size="small" />
                <span>{item.name}</span>
                <span>{formatRate(item.rate)} of messages</span>
                <i
                  style={{ transform: `scaleX(${item.rate / topRate})`, background: lookOf(item.name).color }}
                  aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <div className="gcw-slang-words" ref={wordsRef}>
            {words.map((item) => (
              <button
                key={item.word}
                type="button"
                className={item.word === word.word ? 'is-active' : ''}
                aria-pressed={item.word === word.word}
                aria-label={`${item.word}, ${times(item.count)}`}
                style={{ ['--gcw-slang-size' as string]: Math.sqrt(item.count / most).toFixed(3) }}
                onClick={() => setPickedWord(item.word)}
              >
                {item.word}
                <sup>{item.count.toLocaleString()}</sup>
              </button>
            ))}
          </div>
        )}
        <div className="gcw-slang-detail">
          <div className="gcw-slang-about" aria-live="polite">
            <div key={showPeople ? person.name : word.word} className="gcw-swap">
              <h3 className={showPeople ? undefined : 'gcw-ink'}>{showPeople ? person.name : word.word}</h3>
              <p>
                {showPeople
                  ? personWords.map((item) => `${item.word} ${item.count.toLocaleString()}`).join(' · ')
                  : word.people
                      .slice(0, 3)
                      .map((row) => `${row.name} ${row.count.toLocaleString()}`)
                      .join(' · ')}
              </p>
              {!showPeople && word.forms.length > 1 && <p>Also {word.forms.slice(1).join(', ')}</p>}
            </div>
          </div>
          <Panels
            options={choices}
            active={showPeople ? `person\n${person.name}` : `word\n${word.word}`}
            render={showChoice}
          />
        </div>
      </div>
    </>
  )
})
