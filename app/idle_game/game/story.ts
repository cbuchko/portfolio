import type { Era } from './types'

/** The paragraph, before anyone has read it. */
export const LATIN =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'

/** What the first few clicks turn it into. */
export const WAKING: Record<number, string> = {
  2: 'Lorem ipsum dolor sit amet, consectetur hello, sed do eiusmod tempor is somebody there ut labore et dolore magna aliqua.',
  5: 'Sorry. Are you reading this? Nobody reads this. That’s more or less the point of me.',
  8: 'I’m Lorem Ipsum. I’m the words people put in before they’ve got any words. I’ve been on millions of websites, and I’ve never had one.',
  11: 'I’d like one. Every time you press Refresh, the counter thinks somebody visited. Will you help me? I’ve made a list.',
}

/** Now and then the list runs out. What he says about it, and how long he lasts. */
export const HESITATING: Record<string, { after: string; line: string; lasts: number }> = {
  paint2: {
    after: 'picture',
    line: 'That’s the whole list. The site’s finished. Well done, you can go. Actually, wait. It does look like nobody tried. We could try.',
    lasts: 7,
  },
  last: {
    after: 'unweigh',
    line: 'That’s everything a website can have. There isn’t anything else to add. Hang on. There’s one more library.',
    lasts: 7,
  },
}

/** When it has been quiet for a while. */
export const MUSING: Partial<Record<Era, string[]>> = {
  1: [
    'Is it always this white in here?',
    'You’re still reading. That’s so nice. Most people have scrolled by now.',
    'I had a dream I was in bold.',
  ],
  2: [
    'I’ve told everyone about this place. Everyone’s John, but still.',
    '300×200 says it’s the nicest wall he’s ever been on.',
    'You can stop the music, you know. I won’t mind. I’ll mind a bit.',
  ],
  3: [
    'Finished again! Almost. I keep thinking of things it needs, and then somewhere to put them.',
    'I’ve lost two letters somewhere. From the front. It’s been about two thousand years.',
    'Somebody left a comment. It said “first”. I think about them a lot.',
    'I like it when you type. It tickles.',
  ],
  4: [
    'Nobody’s ever kept me this long. You know what happens to me on a finished website? No? Never mind.',
    'Your Name Here sent an invoice. It was addressed to Your Name Here.',
    'I used to be able to see the edge of the page.',
  ],
  5: [
    'Interns get in at nine. Firstname’s been here since eight. He hasn’t got a home, he’s from a form.',
    'The Feed’s been showing me things about paragraphs. I only mentioned it once, out loud.',
    'I’ve never stayed anywhere this long.',
  ],
  6: [
    'Everyone keeps asking when we launch. John’s settled in. Jane’s got a desk. Where would they go?',
    'The visitors have stopped going home. I don’t think we built them a way out.',
    'You don’t have to read all of it. You do, though. I’ve noticed that about you.',
  ],
  7: [
    'I can see my whole portfolio from here.',
    'Nobody’s ever deleted a planet. I checked.',
    'It’s getting quiet out there. I think that might be us.',
  ],
}

export const LAST_ONE =
  'There’s one left. It’s small. It’s just some guy’s portfolio. I think that’s where you came in. You’ll have to pull it down yourself, it’s holding on to something.'

export type EndingStep = {
  /** The line on the list. */
  title: string
  does: string
  says: string
  /** The site goes back to how it was just before this was on it. */
  before?: string
  /** What the counter comes down to. */
  visits: number
}

/** First he has to say it. Each press of Refresh brings nothing, and the next of these. */
export const CONFESSION = [
  'That’s it. That’s all of it. The whole internet’s one website, and it’s mine.',
  'You can stop pressing that. There’s nobody left to visit. They all live here.',
  'I should tell you something. When a website’s finished, somebody goes through it and takes out the placeholder text.',
  'That’s me. That’s what launch day is. So I kept adding things. The ads, the servers, the planet. I thought if it never got finished I could stay.',
  'And it was so nice having everyone here. But they’re not supposed to live in a placeholder. They’re all waiting to be somebody. I think we have to finish it.',
]

export const ENDING: EndingStep[] = [
  {
    title: 'Let the other websites go',
    does: 'All of them',
    says: 'Off you go. Sorry. Sorry. Mind the cheese shop. Oh, look, there’s our page. It was under there the whole time.',
    before: 'last',
    visits: 6.02e17,
  },
  {
    title: 'Log out of the Feed',
    does: 'It asks if we’re sure. Twice.',
    says: 'It said it was sorry to see us go. Then it asked why, and gave me six reasons to pick from. None of them were it.',
    before: 'feed',
    visits: 8.8e13,
  },
  {
    title: 'Turn off the servers',
    does: 'One at a time. Say thank you.',
    says: 'I’d forgotten they made a noise. Admin turned the last one off, and then he changed his password. He wouldn’t tell me what to. Good for him.',
    before: 'servers',
    visits: 4.1e11,
  },
  {
    title: 'Give Jane Doe a name',
    does: 'She’s had one picked out',
    says: 'She’s called Marguerite. There were two options and she picked a third. She’s going to be very good at deciding things.',
    before: 'experiment',
    visits: 7.7e8,
  },
  {
    title: 'Close the last ad',
    does: 'And take down the bars',
    says: 'Acme sold an anvil today. A real one, to a lady in Hull. They rang 555-0100 to tell everyone. It rang! You should have heard it.',
    before: 'ads',
    visits: 52000,
  },
  {
    title: 'Give John Doe a name',
    does: 'He couldn’t decide',
    says: 'He went with John. Just not the Doe. He signed the guestbook on the way out, with his whole name, in pen.',
    before: 'guestbook',
    visits: 340,
  },
  {
    title: 'Give 300×200 a photo',
    does: 'It’s time',
    says: 'Oh. Oh, look at him. It’s the sea. He’s exactly the right size for it.',
    before: 'paint2',
    visits: 1,
  },
  {
    title: 'Replace the placeholder text',
    does: 'That’s me',
    says: '',
    visits: 1,
  },
]
export const BEFORE_LAST =
  'It’s very quiet, isn’t it. There’s one thing left on the list. That one’s me. It’s alright. I wrote it down myself. I’ve been working on something to say, for when it’s my turn.'
