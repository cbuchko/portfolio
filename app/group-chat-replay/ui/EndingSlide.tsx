import { StorySection } from '../story/slides'
import { WrappedStats } from '../stats/types'
import { Lineup } from './IntroSlide'

// Where the show ends, on everybody together. What comes after is for digging around.
export function EndingSlide({
  section,
  stats,
  photo,
}: {
  section: StorySection
  stats: WrappedStats
  photo?: string
}) {
  return (
    <section id={section.id} className={`gcw-section gcw-ending ${photo ? 'has-photo' : ''}`}>
      {photo && (
        <>
          <div
            className="gcw-ending-glow"
            style={{ backgroundImage: `url("${photo}")` }}
            aria-hidden="true"
          />
          {/* All of it, whatever its shape, so nobody at the edges is cut off. */}
          <div className="gcw-ending-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="The group" />
          </div>
        </>
      )}
      <div className="gcw-ending-words">
        <h2>{section.title}</h2>
        <p className="gcw-body">{section.body}</p>
      </div>
      {!photo && <Lineup names={stats.messagesByPerson.map((person) => person.name)} />}
    </section>
  )
}
