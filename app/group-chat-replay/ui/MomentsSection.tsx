'use client'

import { memo, useCallback, useMemo, useState } from 'react'
import { WrappedStats } from '../stats/types'
import { StorySection } from '../story/slides'
import { FilterControl } from './FilterControl'
import { MessageColumns } from './MessageColumns'
import { Panels } from './Panels'
import { SectionHead } from './RecapSections'

const EVERYONE = 'all'
const BEST = 60

// The funniest messages, best first.
export const MomentsSection = memo(function MomentsSection({
  section,
  stats,
  photoUrls,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  compact?: boolean
}) {
  const [person, setPerson] = useState(EVERYONE)
  const people = useMemo(() => {
    const senders = new Set(stats.moments.map((moment) => moment.sender))
    const names = stats.messagesByPerson.map((row) => row.name).filter((name) => senders.has(name))
    return names.length > 1 ? [EVERYONE, ...names] : [EVERYONE]
  }, [stats.moments, stats.messagesByPerson])

  const showPerson = useCallback(
    (name: string) => (
      <MessageColumns
        messages={
          name === EVERYONE ? stats.moments.slice(0, BEST) : stats.moments.filter((message) => message.sender === name)
        }
        photoUrls={photoUrls}
        label="messages"
        compact={compact}
      />
    ),
    [stats.moments, photoUrls, compact]
  )

  return (
    <>
      <SectionHead section={section} />
      {people.length > 1 && (
        <div className="gcw-controls">
          <FilterControl
            label="Person"
            value={person}
            onChange={setPerson}
            options={people.map((name) => ({ value: name, label: name === EVERYONE ? 'Everyone' : name }))}
          />
        </div>
      )}
      <Panels options={people} active={person} render={showPerson} />
    </>
  )
})
