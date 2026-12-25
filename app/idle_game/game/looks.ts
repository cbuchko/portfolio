export type Look = { name: string; does: string }

/** Three sets of colours for each time it is painted, and what each is good for. */
export const LOOKS: Record<number, [Look, Look, Look]> = {
  2: [
    { name: 'Sunshine', does: 'Photos bring in twice as much' },
    { name: 'Bubblegum', does: 'Clicks ×3' },
    { name: 'Swimming pool', does: 'Blog posts pay double' },
  ],
  3: [
    { name: 'Sensible blue', does: 'Pages bring in twice as much' },
    { name: 'Garden', does: 'The shop takes twice as much' },
    { name: 'Marmalade', does: 'Clicks ×3' },
  ],
  4: [
    { name: 'Loud', does: 'Pop-ups pay double' },
    { name: 'Peach', does: 'Sponsors offer half as much again' },
    { name: 'Louder', does: 'Languages bring in twice as much' },
  ],
  5: [
    { name: 'Cobalt', does: 'The team brings in twice as much' },
    { name: 'Tomato', does: 'The Feed pays double' },
    { name: 'Moss', does: 'Answering questions pays double' },
  ],
  6: [
    { name: 'Parrot', does: 'Enormous photos bring in twice as much' },
    { name: 'Tree frog', does: 'Lucky mistakes last twice as long' },
    { name: 'Octopus', does: 'Everything you do by hand pays half as much again' },
  ],
}
