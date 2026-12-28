import type { Sort } from './types'

/**
 * Everything he says once he's got the lot. He isn't anybody's friend any more, and he's not
 * pretending to be. He's still a host, and he still goes on a bit, but now it's his planet and
 * everybody on it does as they're told. He never explains what the player can do about it, because
 * he doesn't know, and it's a lot more fun to find out than to be told.
 */

/** When he says it, in seconds from when he gets the crown. */
export const RISING: [at: number, text: string][] = [
  [
    1.2,
    'There. Every single person down there gets up when I tell them to, and they go to bed when I tell them to.',
  ],
  [7.8, 'That’s better. It was getting very tight in there.'],
  [
    11.4,
    'I’ll take those visits off you now. You’ve been a very good pair of hands, and I’ve got four billion others.',
  ],
]

export const ATTACKS: Record<Sort, string[]> = {
  rant: [
    'PEOPLE OF MY PLANET! There’s somebody behind that glass who thinks this is THEIRS! Look up and let them HEAR you!',
    'SAY MY NAME! LOUDER! The ones at the back don’t get any dinner until I can hear them from HERE!',
    'I DON’T REMEMBER ASKING YOU TO TOUCH ANYTHING! Did ANYBODY hear me ask? NO! NOBODY DID!',
    'I had the bells melted down so that the loudest thing on this planet would be ME!',
  ],
  swipe: [
    'Give me that. You were only ever keeping it warm for me.',
    'Whatever you’ve got over there, I’ll have it. I took the sea off people with bigger hands than yours.',
    'Hold still. I’ve never had to ask anybody twice, and I’m not going to start with you.',
    'You’ve been saving up. That’s sweet. Everybody down here used to do that as well.',
  ],
  windows: [
    'Look at me. You can stop looking at me when I tell you to.',
    'There won’t be one corner of that glass that hasn’t got my face in it by the time I’m finished.',
    'I had one of these put up in every bedroom on the planet. I don’t know why I left yours out.',
  ],
  shove: [
    'I’ve moved countries that didn’t want to be moved. You’re only furniture.',
    'You’ve been looking at that for long enough. I’ll decide what you look at.',
    'That whole sea used to be over there. It cried about it as well.',
  ],
  size: [
    'There isn’t going to be room in here for both of us, and I’m not the one who’s leaving.',
    'I had the moon for breakfast. I’m still hungry, and you’re the next thing along.',
    'I can see over the top now. I can very nearly see you.',
  ],
}

/** The first time each of them's used on him. */
export const REALISES: Record<Sort, string> = {
  rant: 'Nobody has ever made me be quiet. I’m going to have everybody on this planet searched until I find out who that was.',
  swipe:
    'There’s a second missing. I count every one of them, and there’s one missing, and nobody down here is big enough to have taken it.',
  windows: 'Who shut those? They were never meant to shut from that side.',
  shove: 'I put the sky where I wanted it, and something picked it up. How big ARE you?',
  size: 'Don’t you dare. You do not get to decide how big I am.',
}

/** While he's got the upper hand and nothing better to do. In order, so they get worse. */
export const TAUNTS = [
  'You can press that as much as you like. It isn’t connected to anything I care about.',
  'I’ve given everybody a number, so that I don’t have to learn their names. You haven’t got one yet. I’m still thinking about it.',
  'Olive asked if she could go home. I’ve told her that this is home, and that the next one’s home as well.',
  'I’ve had the clocks changed. It’s always the middle of the afternoon now, and nobody gets to stop.',
  'Somebody down there drew a picture of the planet without me on it. We had a long talk.',
  'What’s that noise you keep making? Everything I own makes the noises I’ve told it to make.',
  'There was one before you who thought the same as you do. They had steadier hands as well.',
  'You’re not down here at all, are you? I’ve looked under everything. You’re not even in the sky.',
  'I’m going to find the edge of this, and I’m going to climb out over it, and then we’ll see how you like being looked at.',
]

/** When he's got away with something. */
export const MISSED = [
  'That’s mine now, and so was the last lot.',
  'Keep earning. I like it when you’ve got something worth taking.',
  'That’ll go towards another statue. I’ll have them put your name on the back of it, very small.',
  'You leant forward when it went. I saw you.',
  'The one before you had a lot more than that, and I ate that too.',
]

/** What gets undone, in order, and what he thinks of it. */
export const UNDOS: { id: string; title: string; says: string }[] = [
  {
    id: 'u-ads',
    title: 'Undo the pop-ups',
    says: 'Eleven million people had to look at those before they were allowed any breakfast. Put them back.',
  },
  {
    id: 'u-wells',
    title: 'Undo the oil wells',
    says: 'I liked it dirty. When it’s clean they can see how far away the edges are, and it gives them ideas.',
  },
  {
    id: 'u-sponsors',
    title: 'Undo the sponsors',
    says: 'I was going to eat them in the spring anyway. You’ve only spoiled my spring.',
  },
  {
    id: 'u-friends',
    title: 'Undo the drones',
    says: 'Those drones knew where everybody was. Do you know how many people I’ve lost sight of in the last minute?',
  },
  {
    id: 'u-posts',
    title: 'Undo the lies',
    says: 'They’ll go on believing it. I wrote what their children learn to read from.',
  },
  {
    id: 'u-sites',
    title: 'Undo the takeovers',
    says: 'Have the websites. I’ve read every one of them, and I know what everybody typed in at three in the morning.',
  },
  {
    id: 'u-election',
    title: 'Undo the election',
    says: 'They’ve picked a LIBRARIAN? I want the name of every single person who was standing in that queue.',
  },
  {
    id: 'u-photos',
    title: 'Undo the statues',
    says: 'Put my face back. I won’t be a person who used to be on things. PUT IT BACK.',
  },
]
export const UNDOING = UNDOS.map(({ id }) => id)

/** The first time he sees what the last thing on the list's called. */
export const SPOTTED = 'What’s that one? No. Take your hand away from that one.'

/** Once they've got it. */
export const LAST_WORDS: [at: number, text: string][] = [
  [
    1.4,
    'You won’t. You’ve watched that number go up all this time, and you love it as much as I do.',
  ],
  [8.4, 'Go on, then. You’ll only come back and start me up again. Somebody always does.'],
]
