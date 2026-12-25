import type { Era } from './types'

/** What a new website says before anybody has touched it. */
export const OPENING =
  'Welcome to your new website! Replace this text with something about yourself.'

/** What the first few clicks turn it into. */
export const WAKING: Record<number, string> = {
  2: 'Welcome to your new website! Replace this text with something ab– TWO! That’s two! Sorry. Hello.',
  5: 'FIVE. I’m the visitor counter. I came with the website. There’s a button on my head and a number on my front, and up to now it’s been a zero.',
  8: 'It’s a perfectly nice website. It’s just that there’s nothing on it, so nobody comes, so I’ve had nothing to count.',
  11: 'But every time you press Refresh, that’s a visit, and I go up! Shall we put something on it? So that people come? I’ve made a list.',
}

/** Now and then the list runs out. What it says about that, and how long it lasts. */
export const HESITATING: Record<string, { line: string; lasts: number }> = {
  paint2: {
    line: 'That’s the whole list. The website’s finished! Well done, us. Actually, wait. It does look like nobody tried. We could try.',
    lasts: 5,
  },
  last: {
    line: 'That’s everything a website can have. I’ve counted. Hang on. There’s one photo we haven’t put up.',
    lasts: 5,
  },
}

/** When it has been quiet for a while. */
export const MUSING: Partial<Record<Era, string[]>> = {
  1: [
    'Before you came I used to count to ten and then go back to one, so it would last.',
    'A spider walked across the page once. I counted it. I don’t think you’re meant to.',
  ],
  2: [
    'I used to think ten was a lot.',
    'When my number goes down, it’s because we’ve bought something. I don’t mind. It’s the good kind of down.',
    'You can turn the music off, you know. I’ve still got the clicking.',
  ],
  3: [
    'Finished again! Nearly. I keep thinking of things it needs.',
    'I like it when you type. I’ve only got the ten keys, and they’re all numbers.',
    'My button’s never been so shiny. It’s all the pressing.',
    'Do you think they come for the photos? I think some of them come for the egg.',
  ],
  4: [
    'You know what they do with the counter, when a website gets finished? No? Never mind. Shall we add something?',
    'A company rang to ask what the website’s for. I said it’s for visiting.',
    'I used to be able to see the edge of the page.',
  ],
  5: [
    'The team’s still in the air. I took them some water. It’s hard to hand somebody a drink when they keep going past.',
    'Somebody asked if I was the owner. I said I was the counter. They said “the what?” and I said “four billion and six”.',
    'I dreamt it said zero again. I got up and checked. It didn’t.',
  ],
  6: [
    'People keep asking when it’ll be done. I say soon. I’ve been saying soon for a while.',
    'Nobody seems to go home any more. I think we forgot to put a way out.',
    'I’ve had to borrow some digits.',
  ],
  7: [
    'I can see the whole website from here.',
    'I’ve run out of fingers. I didn’t have any fingers.',
    'It’s getting quiet out there. I think that might be us.',
  ],
}

/** Its name is on the list from the start. Every time it is pressed, there is a reason. */
export const LATER = [
  'I’ll do that one later.',
  'The box just says VISITOR COUNTER. That’s not a name, it’s a job.',
  'I’m thinking about it.',
  'It’s hard to pick one. You’ve got yours, somebody just gave it to you.',
  'Let’s do the other things first.',
  'I practised saying “Hi, I’m” to the button. It’s the next bit I get stuck on.',
  'I had a look at what names there are. I’d got to nine hundred and then somebody visited.',
]

export const LAST_ONE =
  'There’s one left. It’s only little. It’s just somebody’s portfolio. Oh. I know that one. You’ll have to pull it in yourself, it’s holding on to something.'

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

/** First it has to say it. Each press of Refresh brings nothing, and the next of these. */
export const CONFESSION = [
  'That’s it. That’s all of it. The whole internet’s one website, and I’ve counted everybody on it.',
  'You can stop pressing that. There’s nobody left to visit. They’re all here.',
  'I should tell you something. It isn’t my website. It’s Connor’s. Connor never got round to it. I just came with it, to count whoever turned up.',
  'And when a website’s finished, they take the counter off. Nobody has one on a proper website. So I kept thinking of one more thing. The pop-ups, the shop, the planet. If it was never finished, I could stay.',
  'But it’s funny. I’ve got everybody now, and it’s only a big number. The best one was the first one. That was you. Everybody else has got somewhere to be. I think we should finish it.',
]

export const ENDING: EndingStep[] = [
  {
    title: 'Let the other websites go',
    does: 'All of them',
    says: 'Off you go! Thank you for coming! Mind the cheese shop. Oh, look, there’s our page. It was under there the whole time.',
    before: 'last',
    leaves: 0.82,
  },
  {
    title: 'Let the team come down',
    does: 'They’ve been in the air since March',
    says: 'They landed! One of them went “oof”, and then it went “click”. They’ve gone back to their own websites. One of them’s got to five already.',
    before: 'team',
    leaves: 0.66,
  },
  {
    title: 'Take me off the Feed',
    does: 'It asks if we’re sure. Twice.',
    says: 'It said it was sorry to see me go, and then it asked me to rate it. The camera’s gone to the seaside. It isn’t taking any pictures. It’s only going to look.',
    before: 'feed',
    leaves: 0.52,
  },
  {
    title: 'Ring the sponsors',
    does: 'Say thank you, and that’ll be all',
    says: 'They were so nice about it. The telephone asked if it could do the last one, so I let it. It said “please leave a message”, and somebody did.',
    before: 'sponsors',
    leaves: 0.38,
  },
  {
    title: 'Close the last pop-up',
    does: 'For nothing, this time',
    says: 'The close button did it by itself. First go! It’s off to be in the corner of something nice.',
    before: 'ads',
    leaves: 0.27,
  },
  {
    title: 'Finish the last post',
    does: 'It only needed one more line',
    says: 'The keyboard typed “The end”. It’s wanted to do that one its whole life. There’s no Q in it or anything.',
    before: 'blog',
    leaves: 0.13,
  },
  {
    title: 'Take my photos down',
    does: 'Leave the one',
    says: 'The fish is back in the sea. The cat’s back with whoever we borrowed it from. And look at my number! It says one. That’s you!',
    before: 'photo',
    leaves: 0,
  },
  {
    title: 'Add my name',
    does: 'It’s been on the list the whole time',
    says: '',
    leaves: 0,
  },
]
export const BEFORE_LAST =
  'It’s quiet, isn’t it? It’s nice. There’s one thing left on the list. I’ve been putting it off. I think you’d be better at it than me.'
