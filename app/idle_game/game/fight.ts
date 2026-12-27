import type { Control, Sort } from './types'

/** Everything he says once he's got the lot, and everything there is to be undone. */

/** When he says it, in seconds from when he gets the crown. */
export const RISING: [at: number, text: string][] = [
  [3.6, 'There you are, partner. I’ve been wanting to have a proper look at you.'],
  [
    7,
    'I’ve got the town and the papers and the sky, and I’ve been down the list twice, and the only thing on it that isn’t mine is you.',
  ],
]

export const ATTACKS: Record<Sort, string[]> = {
  rant: [
    'EVERYBODY LISTEN! I’ve got a list here of everything I’ve ever done for you, and I’m going to read out ALL OF IT!',
    'I’m going to say my name until it’s the only word anybody can remember! RUMMAGE! RUMMAGE! RUMMAGE!',
    'I’ve written a speech about myself! It’s nine hours long, it rhymes, and nobody’s allowed to go to the toilet!',
    'WHO GAVE YOU HALF A BISCUIT? WHO WAS THAT? You’re going to stand there until you say who it was!',
    'I’m telling EVERYBODY that you did it! I’m telling them you typed it, and I’m telling them where you SIT!',
  ],
  swipe: [
    'Give me your hand. I only want to see what you’ve got in it.',
    'I’m coming to get that button off you. You’ve had it long enough.',
    'Hold still. It’ll go a lot better for both of us if you hold still.',
    'Whatever you’ve got over there that does that, I’m having it.',
  ],
  windows: [
    'Let’s see you press anything from underneath all of these!',
    'I kept every picture that anybody ever took of me, and I’ve finally got somewhere to put them.',
    'Have a look at these. There’s no rush, I’ve got a lot more of them.',
    'You used to love it when I put one of these up. You’d get money for it.',
  ],
  shove: [
    'You can’t stop me if you can’t see me. I’m moving the whole thing over here.',
    'This has always been too far to one side, if you ask me. I’ll just give it a push.',
    'I’m moving house, and I’m bringing the house.',
    'Let’s see how you like it when everything you’ve got slides off the table.',
  ],
  size: [
    'I’m going to get so big that there won’t be any room left on your screen for anything else.',
    'You might want to sit a bit further back, partner. I’m not finished growing.',
    'I’ve been eating the moon. There was a lot more of it than I thought.',
    'You wanted this to get bigger. Every single time, you pressed the thing that made it bigger.',
  ],
}

/** The first time each control's been used on him. He's slowly working out where it's coming from. */
export const REALISES: Record<Sort, string> = {
  rant: 'I could feel my mouth going, and there wasn’t anything coming out of it. What did you do to the sound?',
  swipe:
    'What happened to that last second? I had my whole arm out, and then it was a bit later and I didn’t.',
  windows:
    'You shut them. I looked all round the edges of those windows, and I couldn’t find anywhere to shut them from.',
  shove:
    'You picked up the entire sky and you put it back where it was. Nobody down here’s got hands like that.',
  size: 'There’s a setting for me? How long has there been a setting for me?',
}

/** When one of them gets through. */
export const MISSED = [
  'That’s better. Let’s all stay just like this.',
  'You see? It’s so much easier for everybody when you let me.',
  'You’re getting tired, partner. You’ve been sitting there for over an hour, I’ve been counting.',
  'You think you’re the first one who got cold feet? The last one cried while they did it. I watched them, from in here.',
  'You enjoyed it. Every number that went up, you leaned a little bit closer to the screen. Don’t tell me that was all me.',
  'Go on, take another bit off. I’ll have it back up while you’re asleep. I don’t sleep, I told you that on the first night.',
  'All those people out there gave me their weekends, and they said thank you. When did anybody last say thank you to you?',
]
/** `%` is whatever it was. */
export const PUTS_BACK = 'I’ve got % back, and you were looking straight at me when I did it.'

/** Things he's made himself, from having a look at the real ones. */
export const FAKES: Record<'mute' | 'pause', string[]> = {
  mute: ['Moot', 'Mule', 'Newt', 'Mite'],
  pause: ['Paws', 'Pours', 'Pawns', 'Porse'],
}

export const CONTROLS: Record<Control, { name: string; key: string; does: string; new_: string }> =
  {
    mute: {
      name: 'Mute',
      key: 'M',
      does: 'For when he’s shouting',
      new_: 'It’s his planet, but it’s your computer. Mute him!',
    },
    pause: {
      name: 'Pause',
      key: 'P',
      does: 'For when he reaches for you',
      new_: 'He only gets as much time as you give him. Pause it just before he grabs you!',
    },
    close: {
      name: 'Close',
      key: '',
      does: 'For the windows. Use the ×',
      new_: 'Close every window with its ×. Don’t trust anything written on a button.',
    },
    drag: {
      name: 'Drag',
      key: 'Arrows',
      does: 'For when he moves everything',
      new_: 'He’s moved your view. Drag it back into the frame.',
    },
    settings: {
      name: 'Rummage’s size',
      key: '',
      does: 'For when he won’t stop growing',
      new_: 'There’s a setting for him! Hold the slider all the way down.',
    },
    undo: {
      name: 'Undo',
      key: 'U',
      does: 'Whenever he lets go',
      new_: 'He’s let go! Now you can undo something he did.',
    },
  }

/** What goes, in order, and what he's got to say about it. `what` is what he calls it. */
export const UNDOS: { id: string; title: string; what: string; says: string }[] = [
  {
    id: 'u-ads',
    title: 'the pop-ups',
    what: 'the pop-ups',
    says: 'You closed Dennis. He was a client. He was very nearly a friend.',
  },
  {
    id: 'u-wells',
    title: 'the oil wells',
    what: 'the oil wells',
    says: 'Do you know how long it took to get it that dirty? I liked not being able to see the end of things.',
  },
  {
    id: 'u-sponsors',
    title: 'the sponsors',
    what: 'the sponsors',
    says: 'Let them go, then. I’ve eaten bigger companies than those out of a bag.',
  },
  {
    id: 'u-friends',
    title: 'the drones and the invasion',
    what: 'the drones',
    says: 'Biscuit, come here. Biscuit, sit. Where are they all going? I pay them to be my friends.',
  },
  {
    id: 'u-posts',
    title: 'the lies',
    what: 'the newspapers',
    says: 'Fine, I was never in a volcano. You’re the one who typed it, partner. Those are your fingerprints.',
  },
  {
    id: 'u-sites',
    title: 'buying everybody’s websites',
    what: 'the websites',
    says: 'You’re not in here at all, are you? You’re out there with a chair and a cup of tea, and I’m in this.',
  },
  {
    id: 'u-election',
    title: 'the election',
    what: 'the crown',
    says: 'They picked a librarian. I don’t think I could have stopped it. I don’t think I could ever have stopped you doing anything.',
  },
  {
    id: 'u-photos',
    title: 'the statues and the photos',
    what: 'the photos',
    says: 'Not the one with the mug. You can have the statues and the films, I don’t care about the films. Please don’t take the one with the mug.',
  },
]
export const UNDOING = UNDOS.map(({ id }) => id)

/** Once it's all undone, and there's one button left. */
export const LAST_WORDS: [at: number, text: string][] = [
  [
    2.4,
    'It’s very quiet, isn’t it? I can see the bakery from here. It’s much smaller than I remember.',
  ],
  [8.2, 'We could do it properly this time. I’d be so much better, partner, I know I would.'],
  [
    14.6,
    'That isn’t our button. Ours only ever does one person at a time. Can we go back to using ours?',
  ],
]
