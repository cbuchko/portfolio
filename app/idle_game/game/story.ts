import type { Era } from './types'

/** What a new website says before anybody has touched it. */
export const OPENING =
  'Welcome to your new website! Replace this text with something about yourself.'

/** What the first few clicks turn it into. */
export const WAKING: Record<number, string> = {
  2: 'Welcome to your new website! Replace this text with something about, sorry, is somebody there?',
  5: 'You can see me? No. You can’t, there’s no photo yet. Hang on. Don’t go.',
  8: 'I’m the man in the photo that comes with the frame. You’ll have seen me. Red jumper, good teeth. You took me out and put your family in.',
  11: 'Nobody’s ever kept me. So I’ve got a website, and I’m going to stay on it. Every time you press Refresh, it thinks somebody visited. Will you help me? I’ve made a list.',
}

/** Now and then the list runs out. What he says about it, and how long he lasts. */
export const HESITATING: Record<string, { line: string; lasts: number }> = {
  paint2: {
    line: 'That’s the whole list. The site’s finished. Well done, you can go. Actually, wait. It does look like nobody tried. We could try.',
    lasts: 5,
  },
  last: {
    line: 'That’s everything a website can have. There isn’t anything else to add. Hang on. There’s one photo I haven’t put up.',
    lasts: 5,
  },
}

/** When it has been quiet for a while. */
export const MUSING: Partial<Record<Era, string[]>> = {
  1: [
    'Is it always this white in here? It was mostly dark, in the frame. You get a bit of light round the edge.',
    'I was on a shelf in a shop for two years. Price sticker right across my forehead.',
  ],
  2: [
    'The jumper isn’t mine. They keep it at the studio. I think about it a lot.',
    'A lady bought me once and didn’t open the packet for six weeks. Best Christmas I’ve had.',
    'You can turn the music off, you know. I won’t mind. I’ll be smiling either way.',
  ],
  3: [
    'Finished again! Nearly. I keep thinking of things it needs.',
    'I’ve been in eleven thousand homes. I’ve seen a lot of kitchen drawers.',
    'I like it when you type. I can’t, I’ve got a mug in one hand and a fish in the other.',
    'They told me to look left a bit. That’s the only direction I’ve ever been given.',
  ],
  4: [
    'Nobody’s ever kept me up this long. You know what happens to me when a frame gets finished? No? Never mind.',
    'A company rang to ask what the website’s for. I smiled. I didn’t know what else to do.',
    'I used to be able to see the edge of the page.',
  ],
  5: [
    'The team’s still in the air. I took them some water. It’s hard to hand somebody water when they’re jumping.',
    'People keep asking who I am. I say I’m the owner. It’s only a little bit not true.',
    'It’s been a while since anybody called me “the photo”.',
  ],
  6: [
    'People keep asking when it’ll be done. I say soon. I’ve got a very trustworthy face.',
    'The visitors have stopped going home. I don’t think we built them a way out.',
    'My face hurts. I don’t think it’s meant to be used for this long.',
  ],
  7: [
    'I can see my whole portfolio from here.',
    'You’d need an enormous frame.',
    'It’s getting quiet out there. I think that might be us.',
  ],
}

/** His name is on the list from the start. Every time it is pressed, there is a reason. */
export const LATER = [
  'I’ll do that one later.',
  'The back of the photo just says MAN, SMILING. That’s not a name, it’s a description.',
  'I’m thinking about it.',
  'It’s hard to pick one. You’ve got yours, somebody just gave it to you.',
  'Let’s do the other things first.',
  'I practised saying “Hi, I’m” in the mirror. It’s the next bit I get stuck on.',
  'Nobody puts a name on the back of a photo they’re going to throw away.',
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

/** First he has to say it. Each press of Refresh brings nothing, and the next of these. */
export const CONFESSION = [
  'That’s it. That’s all of it. The whole internet’s one website, and I’m on the front of it.',
  'You can stop pressing that. There’s nobody left to visit. They all live here.',
  'I should tell you something. It isn’t my website. It came like this, with me in it, for whoever bought it to fill in. That was Connor. Connor never got round to it.',
  'When it’s finished, Connor puts a different photo up. That’s how it works. Somebody turns the little tabs at the back, and out I come. So I kept adding things. The pop-ups, the shop, the planet. I thought if there was always one more thing, nobody would get that far.',
  'But I’ve got everybody stuck in here with me now, and they’ve all got somewhere to be. You can’t just smile at people and keep them. I think we have to finish it.',
]

export const ENDING: EndingStep[] = [
  {
    title: 'Let the other websites go',
    does: 'All of them',
    says: 'Off you go. Sorry. Sorry. Mind the cheese shop. Oh, look, there’s our page. It was under there the whole time.',
    before: 'last',
    leaves: 0.82,
  },
  {
    title: 'Let the team come down',
    does: 'They’ve been in the air since March',
    says: 'They landed! One of them went “oof”. They stood about for a bit, looking at their feet. They’re going to try sitting down next.',
    before: 'team',
    leaves: 0.66,
  },
  {
    title: 'Take me off the Feed',
    does: 'It asks if we’re sure. Twice.',
    says: 'It said it was sorry to see me go, and then it asked me why. The couple have gone for a swim. They’ve been next to that sea for nine years and nobody ever let them in it.',
    before: 'feed',
    leaves: 0.52,
  },
  {
    title: 'Ring the sponsors',
    does: 'Say thank you, and that’ll be all',
    says: 'The hands did it. They let go of each other at the end. I’ve never seen that before. One of them waved.',
    before: 'sponsors',
    leaves: 0.38,
  },
  {
    title: 'Close the last pop-up',
    does: 'For nothing, this time',
    says: 'She laughed all the way through it. Then she stopped, and she looked at the salad, and she said she’s never actually liked it. She’s gone to get chips.',
    before: 'ads',
    leaves: 0.27,
  },
  {
    title: 'Finish the last post',
    does: 'It only needed one more line',
    says: 'Grandmother typed “The end” with one finger and shut the laptop. She says she’s got real grandchildren. I said so why were you here. She said well, you needed someone.',
    before: 'blog',
    leaves: 0.13,
  },
  {
    title: 'Take my photos down',
    does: 'Leave the one',
    says: 'The fish went back in the sea. The cat went back to whoever we borrowed it from. It’s nice, actually. I haven’t had both hands free since I was printed.',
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
  'It’s very quiet, isn’t it. There’s one thing left on the list. I’ve been putting it off. I think you’d be better at it than me.'
