import type { Who } from './types'

/** Each friend gets to be better at something twice on the way up, and it's one or the other. */
export type Perk = {
  who: Who
  /** Which of the two times it's offered. */
  tier: 0 | 1
  title: string
  does: string
  /** How many times quicker it makes them. */
  fast?: number
  /** What it multiplies their job's pay by. */
  pays?: number
}
/** The levels that come with a choice, and the one where they don't need us any more. */
export const PERK_AT = [3, 6] as const
export const TOP = 10

export const PERKS: Record<string, Perk> = {
  paws: { who: 'dog', tier: 0, title: 'Both paws', does: 'Clicks twice as fast', fast: 2 },
  zoomies: { who: 'dog', tier: 0, title: 'Zoomies', does: 'Keeps your streak half full' },
  heavy: { who: 'dog', tier: 1, title: 'Heavy paws', does: 'His clicks are worth ×3' },
  party: { who: 'dog', tier: 1, title: 'Party dog', does: 'His clicks can set off confetti' },

  mouth: { who: 'frog', tier: 0, title: 'Big mouth', does: 'Eats three at a time' },
  fussy: { who: 'frog', tier: 0, title: 'Fussy eater', does: 'Pop-ups pay ×1.5', pays: 1.5 },
  leftovers: { who: 'frog', tier: 1, title: 'Leftovers', does: 'Pop-ups bring visits too' },
  taste: { who: 'frog', tier: 1, title: 'Expensive taste', does: 'Pop-ups pay ×2', pays: 2 },

  bargain: { who: 'goose', tier: 0, title: 'Hard bargain', does: 'Restocking is half price' },
  neck: { who: 'goose', tier: 0, title: 'Long neck', does: 'Shelves hold twice as much' },
  trends: { who: 'goose', tier: 1, title: 'Trend spotter', does: 'Trends last twice as long' },
  stern: { who: 'goose', tier: 1, title: 'Stern look', does: 'Shop cash ×1.5', pays: 1.5 },

  typing: { who: 'pigeon', tier: 0, title: 'Both feet', does: 'Writes twice as fast', fast: 2 },
  trusted: { who: 'pigeon', tier: 0, title: 'Trusted bird', does: 'More people believe the blog' },
  nose: { who: 'pigeon', tier: 1, title: 'Nose for a story', does: 'Picks bolder headlines' },
  reads: { who: 'pigeon', tier: 1, title: 'Long reads', does: 'Posts bring ×1.5', pays: 1.5 },

  spanner: { who: 'mole', tier: 0, title: 'Good spanner', does: 'Fixing pays ×2', pays: 2 },
  pipes: { who: 'mole', tier: 0, title: 'Regular checks', does: 'Things break half as often' },
  toolbox: { who: 'mole', tier: 1, title: 'Whole toolbox', does: 'Fixes everything at once' },
  tape: { who: 'mole', tier: 1, title: 'Better tape', does: 'Broken things cost you half' },

  cameras: { who: 'cat', tier: 0, title: 'Two cameras', does: 'Takes two photos at a time' },
  light: { who: 'cat', tier: 0, title: 'Good light', does: 'Photos ×1.5' },
  fashion: { who: 'cat', tier: 1, title: 'Fashion week', does: 'Works twice as fast', fast: 2 },
  famous: { who: 'cat', tier: 1, title: 'Famous friend', does: 'Photos ×2' },

  charm: { who: 'parrot', tier: 0, title: 'Charm', does: 'Sponsors pay ×1.4', pays: 1.4 },
  louder: { who: 'parrot', tier: 0, title: 'Louder phone', does: 'Sponsors call twice as often' },
  contract: { who: 'parrot', tier: 1, title: 'Small print', does: 'Sponsor cash per second ×2' },
  upfront: { who: 'parrot', tier: 1, title: 'Cash first', does: 'Sponsor cash up front ×3' },

  sense: { who: 'magpie', tier: 0, title: 'Sixth sense', does: 'Twice as many lucky mistakes' },
  shiny: { who: 'magpie', tier: 0, title: 'Holds on tight', does: 'Luck lasts 10s longer' },
  pockets: { who: 'magpie', tier: 1, title: 'Deep pockets', does: 'Lucky mistakes pay cash too' },
  double: { who: 'magpie', tier: 1, title: 'Extra shiny', does: 'Luck is ×7 instead of ×5' },

  torch: { who: 'owl', tier: 0, title: 'Bigger torch', does: 'Brings twice as many people' },
  shortcut: { who: 'owl', tier: 0, title: 'Short cuts', does: 'Works twice as fast', fast: 2 },
  guests: { who: 'owl', tier: 1, title: 'Guest list', does: 'Sites you own bring ×1.5' },
  trip: { who: 'owl', tier: 1, title: 'School trip', does: 'Brings three times as many people' },
}
export const perksFor = (who: Who, tier: number) =>
  Object.keys(PERKS).filter((id) => PERKS[id].who === who && PERKS[id].tier === tier)

/** What happens at the top, what they say they're up to after that, and what more levels are for. */
export const SOLO: Record<Who, { does: string; doing: string; more: string }> = {
  dog: {
    does: 'Never sleeps, and keeps your streak full',
    doing: 'Pressing the button all by himself',
    more: 'His clicks +10%',
  },
  frog: {
    does: 'Pop-ups stop appearing. You still get paid',
    doing: 'Eating pop-ups before you see them',
    more: 'Pop-up cash +10%',
  },
  goose: {
    does: 'The shelves never run out again',
    doing: 'Running the shelves herself',
    more: 'Shop cash +10%',
  },
  pigeon: {
    does: 'Picks every headline without asking',
    doing: 'Running the whole blog himself',
    more: 'What posts bring +10%',
  },
  mole: {
    does: 'Fixes things before you notice',
    doing: 'Fixing things before they show',
    more: 'What fixing pays +10%',
  },
  cat: {
    does: 'Never sleeps, and works twice as fast',
    doing: 'Taking photos day and night',
    more: 'Photos +10%',
  },
  parrot: {
    does: 'Takes every call without you',
    doing: 'Taking all the calls himself',
    more: 'Sponsor cash +10%',
  },
  magpie: {
    does: 'Grabs lucky mistakes the second they show',
    doing: 'Grabbing every lucky one herself',
    more: 'Luck lasts 1s longer',
  },
  owl: {
    does: 'Never sleeps, and works twice as fast',
    doing: 'Bringing people in day and night',
    more: 'People she brings +10%',
  },
}
