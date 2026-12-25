/** What the keyboard mashing comes out as, and three things it could be called. */
export type Draft = { text: string; titles: [honest: string, stretched: string, lie: string] }
export const DRAFTS: Draft[] = [
  {
    text: 'I had my photo taken with a fish today. I wasn’t there when it was caught. They handed it to me and said smile, and I already was.',
    titles: ['I held a fish', 'I caught a fish', 'I am the King of the Sea'],
  },
  {
    text: 'It’s dark in the drawer, but there’s usually a torch in there, and some batteries, and a takeaway menu. You make friends.',
    titles: ['What’s in the drawer', 'What they hide in the drawer', 'I WAS BURIED ALIVE'],
  },
  {
    text: 'People often ask how I got into modelling. I was walking past a door, and it was the wrong door, and they’d already set up the lights.',
    titles: ['How I started', 'How I made it', 'I was born in a volcano'],
  },
  {
    text: 'My morning routine is that I’m already smiling. After that it’s mostly the same as anybody’s, except that I do it in a frame.',
    titles: ['My morning', '5 habits of smiling people', 'Doctors want this smile BANNED'],
  },
  {
    text: 'I tried a new sandwich. I couldn’t eat it, my mouth doesn’t close, but I held it next to my face and everyone said it looked delicious.',
    titles: ['Sandwich news', 'The sandwich that changed me', 'This sandwich can see the future'],
  },
  {
    text: 'I don’t play the guitar. I’d like to get that out in the open. I was asked to hold it like I loved it, and I did my best.',
    titles: ['About the guitar', 'My life in music', 'I wrote all of the songs'],
  },
  {
    text: 'Somebody’s mother picked me up in a shop and said “he looks nice”. She put me back. But she did say it.',
    titles: ['A nice lady', 'I was nearly famous', 'I am married to the Queen'],
  },
  {
    text: 'You’d be surprised how heavy a trophy is. I asked what it was for and they said it was for the photo.',
    titles: ['I held a trophy', 'My award-winning career', 'I won all of the sports'],
  },
  {
    text: 'The cat was borrowed. It was only there for an hour. I still think about it, and I hope it thinks about me, but it was asleep.',
    titles: ['I met a cat', 'Me and my cat', 'I can speak to cats. They’re worried'],
  },
  {
    text: 'It was thirty degrees when they did the snow. The snow was a sheet. I was in the jumper. I’ve never been so warm in my life.',
    titles: ['The snow wasn’t real', 'How I survived the snow', 'I invented winter'],
  },
  {
    text: 'I’ve been on the front of a dentist’s leaflet, and I’d just like to say to everyone who rang up asking for my teeth: they’re not for sale.',
    titles: ['A leaflet I did', 'The teeth they all want', 'My teeth are worth 9 million'],
  },
  {
    text: 'When you buy a frame, there’s a little cardboard leg at the back. That’s what’s holding the whole thing up. Nobody ever thanks it.',
    titles: ['A cardboard leg', 'The leg behind the man', 'I have a secret third leg'],
  },
  {
    text: 'A family had me up for four whole days because they couldn’t agree on a photo. We watched a film. I faced the wrong way, but I heard it.',
    titles: ['Four days in a lounge', 'My years with the family', 'I was raised by humans'],
  },
  {
    text: 'Somebody asked what I’m smiling at. It’s a man called Keith. He was standing next to the camera, holding up a sock.',
    titles: ['What I’m smiling at', 'The truth about the smile', 'KEITH: THE COVER-UP'],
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
    ask: 'hi is this the real you',
    right: 'It’s a photo of the real me',
    wrong: ['Who’s asking', 'No'],
  },
  {
    ask: 'where did you get the jumper',
    right: 'It belongs to the studio',
    wrong: ['What jumper', 'I grew it'],
  },
  {
    ask: 'my mug arrived with your face on it',
    right: 'That’s the one, enjoy',
    wrong: ['Send my face back', 'I’m so sorry'],
  },
  {
    ask: 'can u stop smiling for a sec',
    right: 'I really can’t',
    wrong: ['Can you', 'I’m not smiling'],
  },
  {
    ask: 'do you do weddings',
    right: 'Only in the frame on the gift table',
    wrong: ['I’m already married to the Queen', 'Do I do them what'],
  },
  {
    ask: 'my mum thinks you’re her nephew',
    right: 'Tell her I said hello',
    wrong: ['I am now', 'Tell her to stop'],
  },
  {
    ask: 'is the fish ok',
    right: 'He’s back in the water',
    wrong: ['What fish', 'He was delicious'],
  },
  { ask: 'what are your opening hours', right: 'It’s a website', wrong: ['Nine to five', 'Ow'] },
  {
    ask: 'how do i get out of this website',
    right: 'There’s a cross in the corner',
    wrong: ['You don’t', 'Nobody’s asked before'],
  },
  {
    ask: 'the button moved',
    right: 'It does that, sorry',
    wrong: ['You moved', 'Which button'],
  },
  {
    ask: 'can i speak to the owner',
    right: 'He’s not in at the moment',
    wrong: ['He’s in a drawer', 'What owner'],
  },
  {
    ask: 'i bought the frame, do i keep the photo',
    right: 'You could. Nobody does',
    wrong: ['It’s the law', 'Don’t touch it'],
  },
  { ask: 'whats your name', right: 'I’m still working on it', wrong: ['Man', 'What’s yours'] },
  {
    ask: 'do you have this in blue',
    right: 'The website? Try the colours',
    wrong: ['I am blue', 'Have what'],
  },
  {
    ask: 'my jigsaw has a piece missing',
    right: 'They all do, sadly',
    wrong: ['Have you checked your pockets', 'It’s my nose'],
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
    ask: 'how many teeth is that',
    right: 'All of them',
    wrong: ['Nine', 'They’re not mine'],
  },
  {
    ask: 'help i clicked an ad',
    right: 'Close it, we get paid',
    wrong: ['Run', 'Click it again'],
  },
  {
    ask: 'can you play us a song',
    right: 'I only hold the guitar',
    wrong: ['Which one', 'I just did'],
  },
  {
    ask: 'grandmother typed back at me',
    right: 'She likes you',
    wrong: ['Whose', 'That’s not a grandmother'],
  },
]
export const THANKS = [
  'Thank you!!',
  'you’re so nice',
  'omg he answered',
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
  ['He looks nice.', 'Somebody’s mother'],
  ['I put my own photo in and then I felt bad about it.', 'Frame owner'],
  ['Those teeth.', 'A dentist'],
  ['He never once stopped smiling. Even when I asked.', 'A visitor'],
  ['I came for the egg and I stayed for the man.', 'Somebody hungry'],
  ['The sock was my idea.', 'Keith'],
]

export const MISSION = 'We empower people to be smiled at, at scale, together.'

/** Pages for what people look up. He is on every one of them. */
export const PAGES = [
  'How to boil an egg',
  'What time is it',
  'How to fold a fitted sheet',
  'Is it going to rain',
  'Can dogs eat grapes (no)',
  'How to smile',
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
  'Who is this man',
  'How to stop smiling',
  'Best soup',
]

export const LANGUAGES: [code: string, name: string][] = [
  ['fr', 'Homme, souriant'],
  ['es', 'Hombre, sonriendo'],
  ['de', 'Mann, lächelnd'],
  ['it', 'Uomo, sorridente'],
  ['pt', 'Homem, a sorrir'],
  ['ja', '男性、笑顔'],
  ['nl', 'Man, glimlachend'],
  ['sv', 'Man, leende'],
  ['pl', 'Mężczyzna, uśmiechnięty'],
  ['tr', 'Adam, gülümseyen'],
  ['el', 'Άντρας, χαμογελαστός'],
  ['ko', '남자, 미소'],
  ['fi', 'Mies, hymyilevä'],
  ['cy', 'Dyn, yn gwenu'],
  ['zh', '男人，微笑'],
  ['cs', 'Muž, usmívající se'],
  ['hu', 'Férfi, mosolyogva'],
  ['is', 'Maður, brosandi'],
  ['ro', 'Bărbat, zâmbind'],
  ['vi', 'Người đàn ông, mỉm cười'],
]

/** Announcements, from somebody who has nothing to announce. */
export const BARS: [text: string, button: string][] = [
  ['This is a bar.', 'Good'],
  ['Free smile with every order.', 'Shop'],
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
  'Frames & Framing',
  'Teeth Monthly',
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
    'The dentist with my teeth',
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
    ask: 'Select every photo where he is smiling',
    right: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    cells: shots(3, 6, 2, 9, 11, 5, 12, 0, 13),
  },
  {
    ask: 'Select everybody who isn’t him',
    right: [1, 3, 7],
    cells: [
      'shot/4',
      'salad',
      'shot/7',
      'grandmother',
      'shot/2',
      'shot/10',
      'shot/0',
      'hardhat',
      'shot/9',
    ],
  },
  {
    ask: 'Select everything that belongs to him',
    right: [],
    cells: shots(6, 9, 12, 8, 1, 14, 5, 3, 10),
  },
  { ask: 'Select every hot drink', right: [2, 6], cells: shots(4, 9, 0, 13, 2, 7, 15, 10, 12) },
  {
    ask: 'Select anybody whose feet are off the ground',
    right: [4],
    cells: [
      'shot/3',
      'hands',
      'shot/8',
      'couple',
      'team',
      'shot/11',
      'headset',
      'shot/12',
      'pointing',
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
