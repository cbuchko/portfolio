import { useState, type CSSProperties } from 'react'
import * as battle from '../game/jobs/battle'
import * as rivals from '../game/jobs/rivals'
import { BOSSES } from '../game/story'
import type { Match, Played, Round } from '../game/types'
import { KINDS, rank, RARITIES, weakTo, website } from '../game/websites'
import { Swap } from './Rivals'
import { useGame, useRunner } from './runner'
import { CardBack, KindTag, nameOf, SiteCard } from './SiteCard'

/**
 * Our websites against somebody else's. Everything they've got is laid out along the top, and all
 * anybody has to work out is which one's coming next, and what beats it.
 */
export const Battle = () => {
  const match = useGame(({ state }) => state.rivals.match)
  if (!match) return null
  return (
    <div className="battle" data-who={match.who} role="dialog" aria-label="A battle">
      <Who match={match} />
      {match.stage === 'ready' && <Ready match={match} />}
      {(match.stage === 'pick' || match.stage === 'clash') && (
        <Playing key={match.rounds.length} match={match} />
      )}
      {match.stage === 'over' && <Over match={match} />}
    </div>
  )
}

const Who = ({ match }: { match: Match }) => {
  const [we, they] = battle.score(match)
  const who = BOSSES[match.who]
  return (
    <header className="battle-top">
      <Score many={we} name="You" ours />
      <p>
        <b>{battle.nameOf(match)}</b>
        <span>{who?.best ?? 'Wants a battle'}</span>
      </p>
      <Score many={they} name="Them" />
    </header>
  )
}
const Score = ({ many, name, ours }: { many: number; name: string; ours?: boolean }) => (
  <p className="score" data-ours={ours || undefined} aria-label={`${name}: ${many}`}>
    <span>{name}</span>
    <i data-on={many > 0 || undefined} />
    <i data-on={many > 1 || undefined} />
  </p>
)

/** What they've got to say, which nobody small has much of. */
const Says = ({ match, line }: { match: Match; line: 'hello' | 'up' | 'down' | 'end' }) => {
  const who = BOSSES[match.who]
  return who ? <p className="battle-says">“{who[line]}”</p> : null
}

/** One of theirs, along the top. `how` is what'd happen if we played whichever one's picked. */
const Theirs = ({
  card,
  how,
  gone,
  leans,
  prize,
}: {
  card: Played
  how?: 0 | 1
  gone?: Round
  leans?: boolean
  prize?: boolean
}) => (
  <li
    data-gone={gone ? (gone.won ? 'lost' : 'won') : undefined}
    data-how={how === undefined ? undefined : how ? 'win' : 'lose'}
    data-leans={leans || undefined}
  >
    <SiteCard card={card} small />
    {leans && <em className="leans">Likely next</em>}
    {how !== undefined && <em className="how">{how ? 'You’d win' : 'You’d lose'}</em>}
    {gone && <em className="how">{gone.won ? 'Beaten' : 'Beat you'}</em>}
    {prize && !gone && how === undefined && !leans && <em className="how">The prize</em>}
  </li>
)

// ————————————————————————————————————————————————— before it starts

const lower = (text: string) => text[0].toLowerCase() + text.slice(1)

const Ready = ({ match }: { match: Match }) => {
  const { act } = useRunner()
  const stake = useGame((game) =>
    match.stake === null ? undefined : rivals.card(game, match.stake)
  )
  const choices = useGame((game) => battle.fair(game, battle.prizeOf(match)).length)
  const first = useGame(({ state }) => !state.rivals.wins && !state.rivals.losses)
  const who = battle.boss(match.who)
  return (
    <div className="ready">
      <Says match={match} line="hello" />
      <div className="stakes">
        <div>
          <h3>Win, and you get</h3>
          <SiteCard card={battle.prizeOf(match)} />
          {who?.gets && <p className="extra">and {lower(who.gets)}</p>}
        </div>
        <div>
          <h3>Lose, and they get</h3>
          {stake ? (
            <>
              <SiteCard card={stake} />
              {choices > 1 && (
                <button className="mini" onClick={() => act((game) => battle.restake(game))}>
                  Put up a different one
                </button>
              )}
            </>
          ) : (
            <p className="nothing">
              Nothing
              <span>{match.who === 'nan' ? 'She won’t hear of it' : 'You’re insured'}</span>
            </p>
          )}
        </div>
        <div className="their-hand">
          <h3>They’ll play these, in any order</h3>
          <ul>
            {match.hand.map((card, at) => (
              <Theirs key={at} card={card} />
            ))}
          </ul>
          {first && (
            <p className="lesson">
              Best of 3. Each round, play a website that beats theirs. If neither beats the other,
              the rarer one wins.
            </p>
          )}
        </div>
      </div>
      <p className="battle-do">
        <button className="btn go" onClick={() => act((game) => battle.go(game))}>
          Battle!
        </button>
        <button className="btn" onClick={() => act((game) => battle.walkAway(game))}>
          Not now
        </button>
      </p>
    </div>
  )
}

// ————————————————————————————————————————————————— a round

const kind = ({ site }: Played) => KINDS[website(site).kind].name
/** Why it went the way it did, in one line. */
const because = ({ ours, won, why }: Round, theirs: Played) => {
  const [best, worst] = won ? [ours, theirs] : [theirs, ours]
  if (why === 'kind') return `${kind(best)} beats ${kind(worst)}`
  if (why === 'rarity')
    return `Neither beats the other, but ${RARITIES[rank(best.site)]} beats ${RARITIES[rank(worst.site)]}`
  return 'Dead even, so it goes to you'
}

const Playing = ({ match }: { match: Match }) => {
  const { act } = useRunner()
  const { hand, rounds, stage, plays, leans, seen, peeks, agains } = match
  const cards = useGame(({ state }) => state.rivals.cards)
  const all = battle.ours(match, cards)
  const [picked, setPicked] = useState<number | null>(null)
  const clash = stage === 'clash' ? rounds[rounds.length - 1] : null
  const mine = all.find(({ card }) => card.id === picked)?.card
  const rest = battle.left(match)
  const [we, they] = battle.score(match)
  const over = we > 1 || they > 1
  return (
    <>
      <ul className="along">
        {hand.map((card, at) => (
          <Theirs
            key={at}
            card={card}
            gone={rounds.find((round) => round.theirs === at)}
            how={mine && rest.includes(at) ? battle.outcome(mine, card).won : undefined}
            leans={!clash && !seen && leans === at}
          />
        ))}
      </ul>
      {clash ? (
        <>
          <div className="clash" data-won={clash.won || undefined}>
            <span className="clash-ours">
              <SiteCard card={clash.ours} />
            </span>
            <span className="clash-theirs">
              <SiteCard card={hand[clash.theirs]} />
            </span>
          </div>
          <div className="verdict" data-won={clash.won || undefined}>
            <h2>{clash.won ? 'You win the round' : 'They win the round'}</h2>
            <p>{because(clash, hand[clash.theirs])}</p>
            {!over && <Says match={match} line={clash.won ? 'down' : 'up'} />}
          </div>
          <p className="battle-do" data-late>
            {!clash.won && agains > 0 && (
              <button className="btn" onClick={() => act((game) => battle.again(game))}>
                Play that again
              </button>
            )}
            <button className="btn go" onClick={() => act((game) => battle.onward(game))}>
              {over ? 'See who won' : 'Next round'}
            </button>
          </p>
        </>
      ) : (
        <>
          <div className="facing">
            <span className="face-ours" data-empty={!mine || undefined}>
              {mine ? <SiteCard card={mine} small /> : 'Pick one of yours'}
            </span>
            <b>Round {rounds.length + 1}</b>
            <span className="face-theirs">
              {seen ? <SiteCard card={hand[plays]} small /> : <CardBack />}
            </span>
            <p className="facing-says">
              {seen ? (
                <>
                  They’re playing this. It loses to <KindTag kind={weakTo(hand[plays].site)} />
                </>
              ) : (
                <>
                  They usually give it away. If it’s that one, play{' '}
                  <KindTag kind={weakTo(hand[leans].site)} />
                </>
              )}
            </p>
            <p className="battle-do">
              <button
                className="btn go"
                aria-disabled={!mine}
                onClick={() => mine && act((game) => battle.play(game, mine.id))}
              >
                {mine ? 'Play it' : 'Pick a website'}
              </button>
              {peeks > 0 && !seen && (
                <button className="btn" onClick={() => act((game) => battle.peek(game))}>
                  Have a peek
                </button>
              )}
            </p>
          </div>
          <ul className="mine">
            {all.map(({ card, wins }) => (
              <li key={card.id}>
                <button
                  aria-pressed={card.id === picked}
                  aria-label={`${nameOf(card)}, beats ${wins} of ${rest.length}`}
                  onClick={() => setPicked(card.id === picked ? null : card.id)}
                >
                  <SiteCard card={card} small />
                  <span className="odds" data-all={wins === rest.length || undefined}>
                    Beats {wins} of {rest.length}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

// ————————————————————————————————————————————————— and what came of it

const Over = ({ match }: { match: Match }) => {
  const { act } = useRunner()
  const { won, got, lost, who } = match
  const card = useGame((game) => (got === null ? undefined : rivals.card(game, got)))
  const prize = battle.prizeOf(match)
  const gets = battle.boss(who)?.gets
  return (
    <div className="over" data-won={won || undefined}>
      <h2>{won ? 'You won!' : 'They won'}</h2>
      <Says match={match} line={won ? 'end' : 'up'} />
      {won ? (
        <>
          <p>
            {got === null
              ? 'You’ve got that one, so here’s a free box instead'
              : `${nameOf(prize)} is yours now`}
            {gets && (
              <>
                , and <b>{lower(gets)}</b>
              </>
            )}
          </p>
          <span className="won-card" data-rank={rank(prize.site)}>
            <i className="rays" />
            <SiteCard card={prize} />
          </span>
          {card && !card.live && <Swap id={card.id} />}
        </>
      ) : (
        <>
          <p>
            {lost !== null
              ? `They’ve taken ${website(lost).name}. They’ll be back, and you can win it off them again.`
              : 'You haven’t lost anything. Have another go whenever you like.'}
          </p>
          {lost !== null && (
            <span className="lost-card">
              <SiteCard card={{ site: lost }} shut />
            </span>
          )}
        </>
      )}
      <p className="battle-do">
        <button className="btn go" onClick={() => act((game) => battle.close(game))}>
          {card && !card.live ? 'Keep it spare' : 'Done'}
        </button>
        {!won && who === 'nan' && (
          <button
            className="btn"
            onClick={() =>
              act((game) => {
                battle.close(game)
                battle.face(game, 'nan')
              })
            }
          >
            Play her again
          </button>
        )}
      </p>
    </div>
  )
}

/** Who's up for one, for the list. Whoever's worth the most is always first. */
export const Challengers = () => {
  const { act } = useRunner()
  const next = useGame((game) => battle.next(game)?.id)
  const foe = useGame(({ state }) => state.rivals.foe)
  const wait = useGame(({ state }) => Math.ceil(state.rivals.nextFoe / 5) * 5)
  const can = useGame((game) => battle.canPlay(game))
  const few = useGame(({ state }) => state.rivals.cards.length < battle.LEAST)
  const over = useGame((game) => !rivals.missing(game).length && !game.state.rivals.taken.length)
  const [wins, losses] = useGame(
    ({ state }) => `${state.rivals.wins} ${state.rivals.losses}`
  ).split(' ')
  const boss = next && battle.boss(next)
  // Once there's nothing left to win there's nobody left to win it off.
  if (over && !boss && !foe) return null
  return (
    <>
      <div className="heading">
        <h2>Battles</h2>
        {+wins + +losses > 0 && (
          <span className="makes">
            {wins} won, {losses} lost
          </span>
        )}
      </div>
      {few ? (
        <p className="about">You need {battle.LEAST} websites before anybody will play you.</p>
      ) : (
        <ul className="rows foes">
          {boss && (
            <Foe
              hand={boss.hand}
              name={BOSSES[boss.id].name}
              best={BOSSES[boss.id].best}
              gets={boss.gets}
              can={can}
              go={() => act((game) => battle.face(game, boss.id))}
            />
          )}
          {foe ? (
            <Foe
              hand={foe.hand}
              best={foe.back ? 'Wants another go' : 'Wants a battle'}
              gets={foe.back ? 'Win it back' : undefined}
              can={can}
              go={() => act((game) => battle.challenge(game))}
            />
          ) : (
            <li className="foe-next">Somebody else will turn up in about {Math.max(5, wait)}s</li>
          )}
        </ul>
      )}
    </>
  )
}
const Foe = ({
  hand,
  name,
  best,
  gets,
  can,
  go,
}: {
  hand: Played[]
  name?: string
  best: string
  gets?: string
  can: boolean
  go: () => void
}) => {
  const { site } = hand[hand.length - 1]
  return (
    <li>
      <button className="buy foe" data-can={can || undefined} aria-disabled={!can} onClick={go}>
        <SiteCard card={{ site }} small />
        <span className="what">
          <small>{best}</small>
          <b>{name ?? website(site).name}</b>
          <span className="foe-has">
            Has{' '}
            {hand.map((card, at) => (
              <KindTag key={at} kind={website(card.site).kind} bare />
            ))}
          </span>
          <span className="foe-power">
            {gets && `${gets}. `}
            {website(site).does}
          </span>
        </span>
        <span className="foe-go" style={{ '--part': 1 } as CSSProperties}>
          Battle
        </span>
      </button>
    </li>
  )
}
