export type Look = { name: string; does: string }

/** Three sets of colours for each time it is painted, and what each is good for. */
export const LOOKS: Record<number, [Look, Look, Look]> = {
  2: [
    { name: 'Sunshine', does: 'Badges bring twice as much' },
    { name: 'Bubblegum', does: 'Clicks ×3' },
    { name: 'Swimming pool', does: 'The guestbook pays three times as much' },
  ],
  3: [
    { name: 'Sensible blue', does: 'Keywords bring twice as much' },
    { name: 'Garden', does: 'Posts work 50% better' },
    { name: 'Marmalade', does: 'Clicks ×3' },
  ],
  4: [
    { name: 'Loud', does: 'Ads pay twice as much' },
    { name: 'Peach', does: 'Winning buttons last twice as long' },
    { name: 'Louder', does: 'Backlinks bring twice as much' },
  ],
  5: [
    { name: 'Cobalt', does: 'Interns bring twice as much' },
    { name: 'Tomato', does: 'Trends last longer' },
    { name: 'Moss', does: 'Servers fill up slower' },
  ],
  6: [
    { name: 'Parrot', does: 'Libraries bring twice as much' },
    { name: 'Tree frog', does: 'Passing the human check lasts twice as long' },
    { name: 'Octopus', does: 'Crowds stay twice as long' },
  ],
}
