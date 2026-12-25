/** What the keyboard mashing comes out as, and three things it could be called. */
export type Draft = { text: string; titles: [honest: string, stretched: string, lie: string] }
export const DRAFTS: Draft[] = [
  {
    text: 'I counted a fish today. There was one. I went back later to check, and there was still one. So that’s one fish, twice.',
    titles: ['I counted a fish', 'I caught a fish', 'I am the King of the Sea'],
  },
  {
    text: 'It was quiet before anybody came. I didn’t mind. I practised. I can do one to ten in under a second, and nobody’s ever asked me to.',
    titles: [
      'How I practise',
      'Fastest counter in the world',
      'I can see the future (it’s eleven)',
    ],
  },
  {
    text: 'People ask how I got into counting. Somebody pressed a button, and it was on my head, and it all went from there.',
    titles: ['How I started', 'How I made it to the top', 'I was born in a volcano'],
  },
  {
    text: 'My morning routine is that I check what the number is, and then I remember it. After that I’m free until somebody visits.',
    titles: ['My morning', '5 habits of very big numbers', 'Doctors want this number BANNED'],
  },
  {
    text: 'I tried a new sandwich. I haven’t got anywhere to put a sandwich, but I counted it, and everyone said it looked delicious.',
    titles: [
      'Sandwich news',
      'The sandwich that changed me',
      'This sandwich is over 900 years old',
    ],
  },
  {
    text: 'I don’t play the guitar. I’d like to get that out in the open. I was asked to hold it like I loved it, and I did my best.',
    titles: ['About the guitar', 'My life in music', 'I wrote all of the songs'],
  },
  {
    text: 'Somebody’s mother came to the website today. She stayed for four whole minutes. She said “oh, that’s nice”, and I think she meant it.',
    titles: ['A nice lady', 'I was nearly famous', 'I am married to the Queen'],
  },
  {
    text: 'You’d be surprised how heavy a trophy is. I asked what it was for, and they said it was for the photo.',
    titles: ['I held a trophy', 'My award-winning career', 'I won all of the sports'],
  },
  {
    text: 'The cat was borrowed. It was only here for an hour. It pressed my button with its paw, twice, and I counted it both times.',
    titles: ['I met a cat', 'Two cats visited', 'I can speak to cats. They’re worried'],
  },
  {
    text: 'I tried to count the snow. I’d got to about four hundred when some of it landed on the bit I’d already done.',
    titles: ['I lost count of the snow', 'How I survived the snow', 'I invented winter'],
  },
  {
    text: 'My favourite number is one. People think it’ll be something bigger. But it’s a very big jump, from zero to one.',
    titles: ['My favourite number', 'The number they all want', 'I own the number one'],
  },
  {
    text: 'When you buy a website, there’s a lot of little bits in the box that nobody ever takes out. I was next to the clock. We got on.',
    titles: ['What’s in the box', 'What they leave in the box', 'I AM WORTH NINE MILLION'],
  },
  {
    text: 'It’s hard to count people who won’t stay still. I say “could you all just stop a minute”, and then they do, and it’s awkward.',
    titles: ['Counting people', 'How I stopped a crowd', 'I can stop time'],
  },
  {
    text: 'Somebody asked what I do when I get to 999. I go round to zero and start again. It’s fine. It’s like a little holiday.',
    titles: ['What happens at 999', 'The truth about 999', '999: THE COVER-UP'],
  },
  {
    text: 'The website’s nearly done. It’s been nearly done for a while. I’m very good at nearly. I don’t want to talk about what comes after nearly.',
    titles: ['Nearly done', 'The website that never sleeps', 'This website will live for ever'],
  },
]
/** How a lie is told, and how it is likely to go down. */
export const NERVE = ['Tell the truth', 'Stretch it a bit', 'Lie'] as const

export type Ad = { title: string; body: string; button: string; look: string }
export const ADS: Ad[] = [
  {
    title: 'CONGRATULATIONS',
    body: 'You are the 1,000,000th visitor!!! So was the last one!!!',
    button: 'Claim it',
    look: 'flash',
  },
  {
    title: 'Tired of ads?',
    body: 'Try our ad blocker. It’s this ad.',
    button: 'Block',
    look: 'grey',
  },
  {
    title: 'WARNING',
    body: 'Your computer has a virus. Would you like another one?',
    button: 'Oh go on',
    look: 'warn',
  },
  {
    title: 'Hats for dogs',
    body: 'He’s never asked for one. That’s how you know.',
    button: 'Buy hat',
    look: 'photo',
  },
  {
    title: 'One weird trick',
    body: 'Clocks hate her.',
    button: 'What trick',
    look: 'pink',
  },
  {
    title: 'Is your site slow?',
    body: 'It might be all the ads.',
    button: 'See an ad',
    look: 'warn',
  },
  {
    title: 'Lonely?',
    body: 'Single socks in YOUR area.',
    button: 'Meet a sock',
    look: 'pink',
  },
  {
    title: 'Discount Anvils',
    body: 'Now lighter. Not light. Lighter.',
    button: 'Drop one',
    look: 'navy',
  },
  {
    title: 'Free trial',
    body: 'You will be found guilty in 7 days.',
    button: 'Start trial',
    look: 'soft',
  },
  { title: 'ERROR', body: 'Everything is fine.', button: 'Oh no', look: 'warn' },
  {
    title: 'Hot soup',
    body: 'You looked at soup once. We remember.',
    button: 'Soup',
    look: 'photo',
  },
  {
    title: 'Learn the piano',
    body: 'In one night! While asleep! No piano!',
    button: 'Snore',
    look: 'soft',
  },
  {
    title: 'Get rich quick',
    body: 'Just close this ad. That’s it. That’s the scheme.',
    button: 'Get rich',
    look: 'flash',
  },
  {
    title: 'Discount Holes',
    body: 'Portable. No refunds. Mind where you put it.',
    button: 'Dig in',
    look: 'navy',
  },
]

/** How a company sounds on the phone, the more it has been asked for. */
export const MOODS = [
  'They sound very keen.',
  'They sound fine about it.',
  'They’re doing some sums.',
  'They’ve put a hand over the phone.',
  'They’ve gone very quiet.',
]

export type Question = { ask: string; right: string; wrong: [string, string] }
export const QUESTIONS: Question[] = [
  {
    ask: 'hi is this a real person',
    right: 'No, I’m the counter',
    wrong: ['Who’s asking', 'Are you'],
  },
  {
    ask: 'what number am i',
    right: 'A really good one',
    wrong: ['Not telling', 'Everybody’s number seven'],
  },
  {
    ask: 'my mug arrived with your face on it',
    right: 'That’s the one, enjoy',
    wrong: ['Send my face back', 'I’m so sorry'],
  },
  {
    ask: 'can u count to a million',
    right: 'Yes, have you got a minute',
    wrong: ['No', 'I just did'],
  },
  {
    ask: 'do you do weddings',
    right: 'I’d love to. How many guests',
    wrong: ['I’m already married to the Queen', 'Do I do them what'],
  },
  {
    ask: 'my mum says hello',
    right: 'Tell her I said hello back',
    wrong: ['Which one', 'Tell her to stop'],
  },
  {
    ask: 'is the fish ok',
    right: 'It’s back in the water',
    wrong: ['What fish', 'It was delicious'],
  },
  {
    ask: 'what are your opening hours',
    right: 'It’s a website, always',
    wrong: ['Nine to five', 'Ow'],
  },
  {
    ask: 'how do i get out of this website',
    right: 'There’s a cross in the corner',
    wrong: ['Through the window', 'Nobody’s asked before'],
  },
  { ask: 'the button moved', right: 'It does that, sorry', wrong: ['You moved', 'Which button'] },
  {
    ask: 'can i speak to the owner',
    right: 'Not in just now, can I help',
    wrong: ['I ate the owner', 'What owner'],
  },
  {
    ask: 'i pressed the button on your head',
    right: 'I felt that! Thank you',
    wrong: ['Don’t', 'That was the off switch'],
  },
  { ask: 'whats your name', right: 'I’m still working on it', wrong: ['Counter', 'What’s yours'] },
  {
    ask: 'do you have this in blue',
    right: 'The website? Try the colours',
    wrong: ['I am blue', 'Have what'],
  },
  {
    ask: 'my jigsaw has a piece missing',
    right: 'They all do, sadly',
    wrong: ['Have you checked your pockets', 'It’s my foot'],
  },
  {
    ask: 'are you hiring',
    right: 'Can you jump and stay up there',
    wrong: ['Yes, you start yesterday', 'Higher than what'],
  },
  {
    ask: 'is the cat for sale',
    right: 'She was only borrowed',
    wrong: ['Make me an offer', 'Which end'],
  },
  {
    ask: 'my dog barks at your cushion',
    right: 'Turn it round, I won’t mind',
    wrong: ['I bark back', 'Get a bigger dog'],
  },
  {
    ask: 'i visited twice is that ok',
    right: 'Even better, I counted both',
    wrong: ['That’s cheating', 'Pick one'],
  },
  { ask: 'help i clicked an ad', right: 'Close it, we get paid', wrong: ['Run', 'Click it again'] },
  {
    ask: 'can you play us a song',
    right: 'I only hold the guitar',
    wrong: ['Which one', 'I just did'],
  },
  {
    ask: 'the keyboard typed back at me',
    right: 'It likes you',
    wrong: ['Whose keyboard', 'Type louder'],
  },
]
export const THANKS = [
  'Thank you!!',
  'you’re so nice',
  'omg it answered',
  'five stars',
  'ok love u',
]
export const HUFFS = ['um ok', 'right', 'i’ll ask someone else', 'rude', 'never mind']

/** Everything the button has been asked to say. The first is what it says to begin with. */
export const BUTTONS = [
  'Refresh',
  'Refresh now',
  'Please refresh',
  'Refresh?',
  'Again',
  'One more',
  'Go on',
  'Press this',
  'Free refresh',
  'Refresh me',
  'Yes',
  'Do it',
  'Learn more',
  'Continue',
  'Have a go',
]

export const PRAISE: [quote: string, from: string][] = [
  ['It’s a website.', 'A visitor'],
  ['Oh, that’s nice.', 'Somebody’s mother'],
  ['It said I was number four thousand and nine. I’ve never been so proud.', 'Number 4,009'],
  ['I pressed its button and it went “click”. Five stars.', 'A visitor'],
  ['Very accurate.', 'An accountant'],
  ['I came for the egg and I stayed for the counter.', 'Somebody hungry'],
  ['Meow.', 'The cat'],
]

export const MISSION = 'We empower people to be counted, at scale, together.'

/** Pages for what people look up. It is on every one of them. */
export const PAGES = [
  'How to boil an egg',
  'What time is it',
  'How to fold a fitted sheet',
  'Is it going to rain',
  'Can dogs eat grapes (no)',
  'How to count to ten',
  'What day is it',
  'How to hang a picture',
  'Is it Tuesday',
  'How long is a piece of string',
  'How to get wax out of a carpet',
  'Why is my cat staring at me',
  'Is this mole normal (ask a doctor)',
  'How to talk to people',
  'Can you freeze cheese',
  'How to un-boil an egg',
  'What is that noise',
  'How many is a lot',
  'How to stop counting',
  'Best soup',
]

export const LANGUAGES: [code: string, name: string][] = [
  ['fr', 'Compteur de visites'],
  ['es', 'Contador de visitas'],
  ['de', 'Besucherzähler'],
  ['it', 'Contatore di visite'],
  ['pt', 'Contador de visitantes'],
  ['ja', '訪問者カウンター'],
  ['nl', 'Bezoekersteller'],
  ['sv', 'Besöksräknare'],
  ['pl', 'Licznik odwiedzin'],
  ['tr', 'Ziyaretçi sayacı'],
  ['el', 'Μετρητής επισκεπτών'],
  ['ko', '방문자 카운터'],
  ['fi', 'Kävijälaskuri'],
  ['cy', 'Rhifydd ymwelwyr'],
  ['zh', '访客计数器'],
  ['cs', 'Počítadlo návštěv'],
  ['hu', 'Látogatószámláló'],
  ['is', 'Gestateljari'],
  ['ro', 'Contor de vizitatori'],
  ['vi', 'Bộ đếm lượt truy cập'],
]

/** Announcements, from somebody who has nothing to announce. */
export const BARS: [text: string, button: string][] = [
  ['This is a bar.', 'Good'],
  ['Free number with every order.', 'Shop'],
  ['The bar above this one is out of date.', 'Update'],
  ['Everything must go. Not me.', 'Go'],
  ['There’s a website under here.', 'Scroll'],
]

export const GOODS_NAMES: [name: string, price: number][] = [
  ['Mug', 9],
  ['Tea towel', 7],
  ['Cushion', 18],
  ['T-shirt', 20],
  ['Clock', 25],
  ['Shower curtain', 30],
  ['Jigsaw (one missing)', 12],
  ['Birthday cake', 28],
  ['Duvet', 55],
  ['Gnome', 34],
  ['Hot air balloon', 41000],
  ['Picture frame (photo included)', 8],
]

export const PAPERS = [
  'The Morning Paper',
  'The Evening Paper',
  'Buttons & Buttoning',
  'Numbers Monthly',
  'The World',
]

/** The rest of the internet, small ones first. */
export const WEBSITES: string[][] = [
  [
    'Pictures of Doors',
    'A cheese shop',
    'Steve’s Lawnmowers',
    'Someone’s wedding',
    'Bridges of Norway',
    'A recipe (after a long story)',
    'My Cat Has A Website',
    'Local bin days',
    'The Lamp Forum',
    'A band that broke up',
    'Is it Tuesday',
    'Knitting, but angry',
    'A dentist',
    'Weather for one field',
    'Left-handed scissors',
    'A school play',
  ],
  [
    'A regional newspaper',
    'Every flight, live',
    'House prices',
    'A dating site for owls',
    'A shop that sells frames',
    'Chess, mostly arguing',
    'Cheap hotels near you',
    'A map of all the maps',
    'The council',
    'Reviews of reviews',
  ],
  [
    'Your bank',
    'The news',
    'The encyclopaedia',
    'All of the videos',
    'The shop that sells everything',
    'The place with the arguments',
    'Everybody’s photos',
    'The search engine',
    'Email',
    'The one for jobs',
  ],
]
export const LAST_WEBSITE = 'connorbuchko.com'

/** Each cell is a photo, by the name it is drawn under. */
export type Puzzle = { ask: string; right: number[]; cells: string[] }
const shots = (...which: number[]) => which.map((one) => `shot/${one}`)
export const PUZZLES: Puzzle[] = [
  {
    ask: 'Select every photo with me in it',
    right: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    cells: shots(3, 6, 2, 9, 11, 5, 12, 0, 13),
  },
  {
    ask: 'Select everybody who isn’t me',
    right: [1, 3, 7],
    cells: [
      'shot/4',
      'cross',
      'shot/7',
      'keyboard',
      'shot/2',
      'shot/10',
      'shot/0',
      'sign',
      'shot/9',
    ],
  },
  {
    ask: 'Select everything that belongs to me',
    right: [],
    cells: shots(6, 9, 12, 8, 1, 14, 5, 3, 10),
  },
  { ask: 'Select every hot drink', right: [2, 6], cells: shots(4, 9, 0, 13, 2, 7, 15, 10, 12) },
  {
    ask: 'Select anybody whose feet are off the ground',
    right: [4],
    cells: [
      'shot/3',
      'telephone',
      'shot/8',
      'camera',
      'team',
      'shot/11',
      'help',
      'shot/12',
      'chart',
    ],
  },
  {
    ask: 'Select every photo with the sea in it',
    right: [1, 5],
    cells: [
      'shot/14',
      'shot/1',
      'shot/3',
      'shot/7',
      'shot/13',
      'shot/11',
      'shot/6',
      'shot/8',
      'shot/10',
    ],
  },
]
