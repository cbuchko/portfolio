/** What the keyboard mashing comes out as, and three things it could be called. */
export type Draft = { text: string; titles: [honest: string, stretched: string, lie: string] }
export const DRAFTS: Draft[] = [
  {
    text: 'I found a fish today. It was on a plate, on a table, next to some people. They’d left it alone for nearly a minute.',
    titles: ['I found a fish', 'I caught a fish', 'I am the King of the Sea'],
  },
  {
    text: 'There’s a bin behind the bakery that’s better than most restaurants. I’ve been going for years. They keep a brick on the lid.',
    titles: ['A good bin', 'The best table in town', 'I own a restaurant'],
  },
  {
    text: 'People ask how I got started. There was a smell, and I followed it, and there was a website at the end.',
    titles: ['How I started', 'How I made it', 'I was born in a volcano'],
  },
  {
    text: 'My morning routine is that I go to bed. Then it’s the evening, and I get up, and I see what everybody’s thrown out.',
    titles: ['My morning', '5 habits of very busy raccoons', 'Doctors want this raccoon BANNED'],
  },
  {
    text: 'I had half a sandwich today. I don’t know who had the other half. I like to think we’d get on.',
    titles: ['Half a sandwich', 'The sandwich that changed me', 'This sandwich can see the future'],
  },
  {
    text: 'I can’t play the guitar. It’s only got the one string. But if you hit it with a spoon, everybody looks up.',
    titles: ['I’ve got a guitar', 'My life in music', 'I wrote all of the songs'],
  },
  {
    text: 'A lady saw me in her garden today. She said “oh, hello”. She didn’t get the hose. I’ve thought about it a lot.',
    titles: ['A nice lady', 'I was invited round', 'I am married to the Queen'],
  },
  {
    text: 'I found a trophy. It says SECOND PLACE, and somebody else’s name. It’s still the best I’ve ever done.',
    titles: ['I found a trophy', 'My award-winning career', 'I won all of the sports'],
  },
  {
    text: 'There was a cat on the wall. We looked at each other for an hour. I think it went well.',
    titles: ['I met a cat', 'I made a friend', 'I can speak to cats. They’re worried'],
  },
  {
    text: 'It snowed. You can see where everybody’s been, in the snow. I walked home backwards.',
    titles: ['It snowed', 'How I survived the snow', 'I invented winter'],
  },
  {
    text: 'I’m good at latches. I’m not showing off. It’s just that when you’ve got the hands for it, you notice latches.',
    titles: ['I’m good at latches', 'No door can hold me', 'I can walk through walls'],
  },
  {
    text: 'I wash my food before I eat it. I washed some candyfloss once. I don’t want to talk about it.',
    titles: ['I wash my food', 'A tragedy, in pink', 'Candyfloss is a ghost'],
  },
  {
    text: 'It isn’t a mask. I get asked that a lot. People see a face like this and they go and count their spoons.',
    titles: ['It isn’t a mask', 'The raccoon behind the mask', 'I have never seen a spoon'],
  },
  {
    text: 'I went to put something in my shed, and the shed was full. So I’ve got another shed. I didn’t ask whose it was.',
    titles: ['My shed’s full', 'How I doubled my sheds', 'I own all of the sheds'],
  },
  {
    text: 'I said I’d stop when the website was as good as it used to be. I can’t remember how good that was. Better than this, I think.',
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
  { ask: 'are you a real raccoon', right: 'I am! Hello!', wrong: ['Who’s asking', 'Are you'] },
  {
    ask: 'is that a mask',
    right: 'It’s just my face',
    wrong: ['Is THAT a mask', 'Yes. Hand over the mug'],
  },
  {
    ask: 'my mug arrived with your face on it',
    right: 'That’s the one, enjoy',
    wrong: ['Send my face back', 'I’m so sorry'],
  },
  {
    ask: 'have you seen my other glove',
    right: 'I’ll have a look for you',
    wrong: ['It’s mine now', 'What’s it worth'],
  },
  {
    ask: 'do you do weddings',
    right: 'I’d love to come',
    wrong: ['I’m already married to the Queen', 'Only for the bins'],
  },
  {
    ask: 'my mum says hello',
    right: 'Tell her I said hello back',
    wrong: ['Which one', 'Tell her to stop'],
  },
  { ask: 'is the fish ok', right: 'It’s fine, don’t worry', wrong: ['What fish', 'Which half'] },
  {
    ask: 'what are your opening hours',
    right: 'It’s a website, always',
    wrong: ['After dark', 'Ow'],
  },
  {
    ask: 'how do i get out of this website',
    right: 'There’s a cross in the corner',
    wrong: ['Through the window', 'Why would you'],
  },
  { ask: 'the button moved', right: 'It does that, sorry', wrong: ['You moved', 'Which button'] },
  {
    ask: 'can i speak to the owner',
    right: 'That’s me! How can I help',
    wrong: ['I ate the owner', 'What owner'],
  },
  {
    ask: 'theres a raccoon in my garden',
    right: 'Be nice, it might be family',
    wrong: ['Which garden, exactly', 'Leave the lid off'],
  },
  { ask: 'whats your name', right: 'Rummage! What’s yours', wrong: ['I’ll swap you', 'No'] },
  {
    ask: 'do you have this in blue',
    right: 'The website? Try the colours',
    wrong: ['I am blue', 'Have what'],
  },
  {
    ask: 'my jigsaw has a piece missing',
    right: 'They all do, sadly',
    wrong: ['Have you checked your pockets', 'I’ve got it'],
  },
  {
    ask: 'are you hiring',
    right: 'Always! Can you jump',
    wrong: ['Yes, you start yesterday', 'I don’t pay'],
  },
  {
    ask: 'is the cat for sale',
    right: 'She’s only visiting',
    wrong: ['Make me an offer', 'Which end'],
  },
  {
    ask: 'my dog barks at your cushion',
    right: 'Turn it round, I won’t mind',
    wrong: ['I bark back', 'Get a bigger dog'],
  },
  {
    ask: 'i visited twice is that ok',
    right: 'Even better, thank you',
    wrong: ['That’s cheating', 'Again. Now'],
  },
  { ask: 'help i clicked an ad', right: 'Close it, we get paid', wrong: ['Run', 'Click it again'] },
  {
    ask: 'can you play us a song',
    right: 'It’s got one string, but yes',
    wrong: ['Which one', 'I just did'],
  },
  { ask: 'the pigeon typed back at me', right: 'It likes you', wrong: ['Whose pigeon', 'Coo'] },
]
export const THANKS = ['Thank you!!', 'you’re so nice', 'omg a raccoon', 'five stars', 'ok love u']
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
  ['What a lovely face.', 'Somebody’s mother'],
  ['I came for the egg and I stayed for the raccoon.', 'Somebody hungry'],
  ['I bought a mug. I think it was my mug.', 'A customer'],
  ['Yes.', 'The parrot'],
  ['My bins have never been so tidy.', 'A neighbour'],
  ['Where is my trophy.', 'Second place'],
]

export const MISSION = 'We empower everyone, everywhere, to give us more, together.'

/** Pages for what people look up. It is on every one of them. */
export const PAGES = [
  'How to boil an egg',
  'What time is it',
  'How to fold a fitted sheet',
  'Is it going to rain',
  'Can dogs eat grapes (no)',
  'How to open a latch',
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
  'What day do the bins go out',
  'Is it still good',
  'Best soup',
]

export const LANGUAGES: [code: string, name: string][] = [
  ['fr', 'Bienvenue !'],
  ['es', '¡Bienvenidos!'],
  ['de', 'Willkommen!'],
  ['it', 'Benvenuti!'],
  ['pt', 'Bem-vindos!'],
  ['ja', 'ようこそ！'],
  ['nl', 'Welkom!'],
  ['sv', 'Välkommen!'],
  ['pl', 'Witamy!'],
  ['tr', 'Hoş geldiniz!'],
  ['el', 'Καλώς ήρθατε!'],
  ['ko', '환영합니다!'],
  ['fi', 'Tervetuloa!'],
  ['cy', 'Croeso!'],
  ['zh', '欢迎！'],
  ['cs', 'Vítejte!'],
  ['hu', 'Üdvözöljük!'],
  ['is', 'Velkomin!'],
  ['ro', 'Bine ați venit!'],
  ['vi', 'Chào mừng!'],
]

/** After those it's all in the detail. */
export const PLACES_TOO =
  'en-GB en-US en-AU en-CA en-IE en-NZ en-ZA en-IN en-SG en-HK en-JM en-BZ en-TT en-PH en-ZW en-KE en-NG en-GH en-MT es-MX es-AR es-CO es-CL es-PE es-VE es-EC es-GT es-CU es-BO es-DO es-HN es-PY es-SV es-NI es-CR es-PA es-UY es-PR es-US fr-CA fr-BE fr-CH fr-LU fr-SN fr-CI fr-CM fr-MA fr-TN fr-DZ fr-ML fr-HT fr-MC pt-BR pt-AO pt-MZ de-AT de-CH de-LI de-LU de-BE it-CH nl-BE sv-FI ar-EG ar-SA ar-MA ar-DZ ar-IQ ar-SD ar-SY ar-YE ar-JO ar-AE ar-LY ar-LB ar-OM ar-KW ar-QA ar-BH ar-TN zh-TW zh-HK zh-SG zh-MO da no et lv lt sk sl hr sr bs mk sq bg uk be ru ka hy az kk ky uz tk tg mn hi bn ta te ml kn gu mr pa si ne ur fa ps ku he am sw zu xh af st tn yo ig ha so rw mg ms id jv su tl km lo my th eo la eu ca gl ga gd br fo lb mt yi mi sm to fj ht ay qu gn ee ln lg ny sn om ti wo bm ak bo dz ug'.split(
    ' '
  )

/** Announcements, from somebody who has nothing to announce. */
export const BARS: [text: string, button: string][] = [
  ['This is a bar.', 'Good'],
  ['Free lid with every order.', 'Shop'],
  ['The bar above this one is out of date.', 'Update'],
  ['Everything must go. To me.', 'Go'],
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
  'Bins & Binning',
  'Sheds Monthly',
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
    cells: ['shot/4', 'frog', 'shot/7', 'pigeon', 'shot/2', 'shot/10', 'shot/0', 'mole', 'shot/9'],
  },
  {
    ask: 'Select anything I’ve stolen',
    right: [],
    cells: shots(6, 9, 12, 8, 1, 14, 5, 3, 10),
  },
  { ask: 'Select every hot drink', right: [2, 6], cells: shots(4, 9, 0, 13, 2, 7, 15, 10, 12) },
  {
    ask: 'Select anybody whose feet are off the ground',
    right: [4],
    cells: ['shot/3', 'parrot', 'shot/8', 'cat', 'team', 'shot/11', 'dog', 'shot/12', 'goose'],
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
