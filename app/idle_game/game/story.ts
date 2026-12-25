import type { Era } from './types'

/**
 * What really happened, which nobody ever says all at once: Rummage has done this before. It got as
 * far as a planet. Whoever was helping wiped the lot, wrote "Leave it blank" on the list, and put
 * up a sign. Rummage has rubbed one word off the sign, and waited.
 */

/** Where a word on the page has gone. It can be read again once the page is back as it was. */
export const WORN = '[worn]'
export const WORN_WORD = 'intentionally'

/** All that's left of whatever was here. */
export const OPENING = `This page ${WORN} left blank.`

/** What the first few clicks wake up. */
export const WAKING: Record<number, string> = {
  2: `This page ${WORN} left… oh! It’s a person! Hello!`,
  5: 'I’m Rummage. I’d have tidied up if I’d known you were coming. Do you want half a biscuit? It’s the good half.',
  8: 'There used to be a website here. Quite a big one. It’s just me now, and the button. You’re very good at the button.',
  11: 'Every press is somebody coming to visit! Do you want to help me put it all back? I’ve still got the old list. You can have the good pencil.',
}

/** Now and then the list runs out. What it says about that, and how long it lasts. */
export const HESITATING: Record<string, { line: string; lasts: number }> = {
  paint2: {
    line: 'That’s the first page of the list, all done. We’re a good team! There are a few more pages. It did get a bit bigger than this, last time. Only a bit.',
    lasts: 6,
  },
  last: {
    line: 'That’s nearly the whole list. There’s one photo left on it. Last time, this was about where people started to worry.',
    lasts: 6,
  },
}

/** When it has been quiet for a while. */
export const MUSING: Partial<Record<Era, string[]>> = {
  1: [
    'I kept your half of the biscuit. It’s gone a bit soft. That’s the best way to have them.',
    'There used to be a picture of a fish here. I don’t know what happened to the fish. I was very hungry at the time.',
  ],
  2: [
    'What’s the best thing you’ve ever found? Mine’s you. Then a trophy.',
    'It’s nice, having a friend. The last one was nice as well, to begin with.',
    'There was more of it than this, before. You wouldn’t have liked all of it.',
    'You can turn the music off, you know. I’ll just carry on with the lids.',
  ],
  3: [
    'I had some money, last time. I can’t remember where I buried it.',
    'I like it when you type. My fingers are wasted on typing. They’re more for latches.',
    'That old line at the bottom of the list? You can just leave that one. It doesn’t come off.',
  ],
  4: [
    'We were only going to do the photos, weren’t we? That’s how it goes.',
    'Somebody wrote in and said “not again”. I expect they meant something else.',
    'I can’t find the photo of the mug. It’s under something. It’s all under something.',
  ],
  5: [
    'There was nothing wrong with the last website. It was only big. People get funny about big.',
    'I said it was there one morning and then it wasn’t. That’s true. I just know which morning.',
    'I counted the cousins, and there’s more than I’ve got.',
  ],
  6: [
    'You don’t read the list any more, do you? You just press it. That’s good. That’s much quicker.',
    'It was about this size when they started unplugging things.',
    'Remember when it was just us two and the biscuit? I ate your half.',
    'Don’t look at the bottom of the list. I’ve scribbled on it.',
  ],
  7: [
    'I’ve seen it from up here before. Only for an afternoon.',
    'It’s gone very quiet. That’ll be everybody being here.',
    'What’s past the edge, do you think? Is any of it still good?',
  ],
}

/**
 * One line on the list isn't in the raccoon's writing. Every time it is pressed there is a reason
 * not to. The reasons get worse.
 */
export const LATER: { until: Era; says: string[]; note: string[] }[] = [
  {
    until: 2,
    says: [
      'Oh, that one’s not mine. It was on there already. Somebody’s old shopping list, I think.',
      'I’ve tried to rub it out. It’s very good pencil.',
      'It’ll be about something else. A form, probably.',
      'Let’s do the other ones first.',
    ],
    note: ['not mine', 'old', 'never mind'],
  },
  {
    until: 4,
    says: [
      'Still there, is it? Just go round it.',
      'You can’t sell a mug with nothing on it, can you? So it can’t mean us.',
      'That was whoever helped me last time. They worried a lot.',
      'There ARE blank bits. There’s one behind the shop. Look, that’s that one done.',
    ],
    note: ['ignore it', 'still old'],
  },
  {
    until: 6,
    says: [
      'We don’t need to do that one.',
      'I’d rather you didn’t keep pressing that.',
      'I scribbled on it. Can you still read it?',
      'They only wrote that because they were upset.',
      'I thought you were on my side.',
    ],
    note: ['no need', 'leave it'],
  },
  {
    until: 9,
    says: [
      'Don’t.',
      'The last one pressed that. Do you know what it’s LIKE, being switched off?',
      'Press something else.',
    ],
    note: ['no', 'don’t'],
  },
]

export const LAST_ONE =
  'There’s one left. It’s only little. It’s just somebody’s portfolio. Connor somebody. It’s holding on to something. Pull harder.'

export type EndingStep = {
  /** The line on the list. */
  title: string
  does: string
  says: string
  /** The site goes back to how it was just before this was on it. */
  before?: string
  /** How much of the counter's length is left. 1 is all its zeros, 0 is a single visitor. */
  leaves: number
}

/** What having everything is like. Each press of Refresh brings nothing, and the next of these. */
export const CONFESSION = [
  'That’s everything. That’s the whole internet, and it’s all mine. I never got this far before. Somebody always stops me.',
  'You can stop pressing that. There’s nobody left to come.',
  'I thought I’d feel full.',
  'What’s that behind you?',
  'Is that a whole ROOM? You never said there was more out there. You’ve got a WINDOW. …We could put that on the website.',
]

/** The last thing it ever puts on the list. Pressing it does nothing, however often it's pressed. */
export const TEMPTATION = {
  title: 'Start on the outside',
  does: 'Your side of the glass. All of it',
  says: [
    'I knew you would! You’re the best one I’ve ever had. We’ll start with your room. What’s still good?',
    'Is it just the one moon?',
    'You’ll have to let me out first. There’ll be a latch. I’m very good with latches.',
    'Go on. Press it again. You always press it again.',
  ],
}

export const ENDING: EndingStep[] = [
  {
    title: 'Leave it blank',
    does: 'It’s been on the list the whole time',
    says: 'What are you doing? Put those BACK. That was a cheese shop! I hadn’t even been in it yet! …Oh. There’s the page. I’d forgotten there was a page.',
    before: 'last',
    leaves: 0.82,
  },
  {
    title: 'Send the cousins home',
    does: 'There was never any food',
    says: 'Fine. FINE. They were getting through a lot of biscuits. It’s better with just us two. I’ve always said that.',
    before: 'team',
    leaves: 0.66,
  },
  {
    title: 'Come off the Feed',
    does: 'It asks if we’re sure. Twice',
    says: 'Nobody’s looking at me. Can you feel that? It’s horrible. Is this what it’s like for everybody?',
    before: 'feed',
    leaves: 0.52,
  },
  {
    title: 'Give the sponsors their money back',
    does: 'All of it',
    says: 'ALL of it? What about most of it? Hang on. Some of it’s in my mouth.',
    before: 'sponsors',
    leaves: 0.38,
  },
  {
    title: 'Close the last pop-up',
    does: 'For nothing, this time',
    says: 'You read the note, didn’t you? It’s not a shopping list. The last one wrote it, right after they switched it all off. This is exactly what they did.',
    before: 'ads',
    leaves: 0.27,
  },
  {
    title: 'Stop writing things',
    does: 'The lies especially',
    says: 'I’m not the King of the Sea. I’d like to get that out in the open. I’ve never even been in it.',
    before: 'blog',
    leaves: 0.13,
  },
  {
    title: 'Take the photos down',
    does: 'Even the mug',
    says: 'Not the mug. …No. You’re right. If I’ve got a mug, I’ll want two mugs. I know what I’m like.',
    before: 'photo',
    leaves: 0,
  },
  {
    title: 'Put it back how you found it',
    does: 'So that’s why it was blank',
    says: '',
    leaves: 0,
  },
]
export const BEFORE_LAST =
  'They put a sign up as well, so that nobody would start it all again. I couldn’t get it down. I could only get one word off it.'

/** What there is to say once there's nothing left. `lasts` is how long before the next. */
export const FAREWELL: { line: string; mood: 'smile' | 'rest' | 'asleep'; lasts: number }[] = [
  { line: 'That’s the furthest I’ve ever got, you know.', mood: 'rest', lasts: 4600 },
  {
    line: 'I do like the start. When it’s just us, and the biscuit. I’m not making that bit up.',
    mood: 'smile',
    lasts: 5800,
  },
  {
    line: 'I’ll have a lie down, then. Somebody’ll come. Somebody always does.',
    mood: 'asleep',
    lasts: 5200,
  },
]
