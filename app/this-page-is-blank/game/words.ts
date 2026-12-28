import { madeUpDraft } from './captions'
import type { Temper } from './types'

/** What the keyboard mashing comes out as, and three things it could be called. */
export type Draft = { text: string; titles: [honest: string, stretched: string, lie: string] }
const DRAFTS: Draft[] = [
  {
    text: 'I found a fish today, and before you ask, yes, it was on a plate, and yes, there were people sitting at the plate. But they’d left it alone for nearly a full minute, and I think that says a lot about where we are as a society.',
    titles: ['I found a fish', 'I caught a fish', 'I am the king of the sea'],
  },
  {
    text: 'There’s a bin behind the bakery that’s better than most restaurants I’ve been thrown out of. I’ve been going there for years. They put a brick on the lid, which I’ve always taken as a kind of handshake.',
    titles: ['A good bin', 'The best table in town', 'I own a restaurant'],
  },
  {
    text: 'People are always asking how I got my start in websites. Well, there was a smell, and I followed the smell, and there was a website at the end of it.',
    titles: ['How I got started', 'How I made it to the top', 'I was born in a volcano'],
  },
  {
    text: 'My morning routine is that I go to bed. Then it’s the evening, so I get up, have a stretch, and go and see what everybody’s decided they don’t want any more.',
    titles: [
      'My morning routine',
      '5 habits of very successful raccoons',
      'Doctors want this raccoon stopped',
    ],
  },
  {
    text: 'I had half a sandwich for lunch and I’ve been thinking ever since about whoever had the other half. I hope they’re doing well. I feel like we’d have a lot to talk about, at least for the length of a sandwich.',
    titles: [
      'Half a sandwich',
      'The sandwich that changed my life',
      'This sandwich can see the future',
    ],
  },
  {
    text: 'I should be upfront and say that I can’t play the guitar, and it’s only got the one string. But if you hit it with a spoon, everybody in the park looks up at the same time, and isn’t that really what music is?',
    titles: ['I have a guitar', 'My life in music', 'I wrote every song you like'],
  },
  {
    text: 'A lady saw me in her garden this evening and she said “oh, hello”. She didn’t scream and she didn’t get the hose. I’ve been thinking about it for five hours.',
    titles: ['A nice lady', 'I was invited to a garden party', 'I am married to the Queen'],
  },
  {
    text: 'I found a trophy that says SECOND PLACE and somebody else’s name on it. I’ve decided that’s still the best I’ve ever done at anything, and I’ve moved my spoon so there’s room on the shelf.',
    titles: ['I found a trophy', 'My award-winning career', 'I won all of the sports'],
  },
  {
    text: 'There was a cat on the wall tonight and we looked at each other for about an hour. Neither of us said anything. I’m pretty sure it went well, but with cats you don’t find out for weeks.',
    titles: ['I met a cat', 'I made a powerful friend', 'I speak cat now, and they’re worried'],
  },
  {
    text: 'It snowed last night, and the thing nobody tells you about snow is that it writes down everywhere you’ve been. I had to walk the whole way home backwards.',
    titles: ['It snowed', 'How I survived the big freeze', 'I invented winter'],
  },
  {
    text: 'I’m good at latches. I’m not trying to show off, it’s just that when you’ve got the hands for it, you start to notice how many of them there are.',
    titles: ['I’m good at latches', 'No door can hold me', 'I can walk through walls'],
  },
  {
    text: 'I like to wash my food before I eat it. A while ago somebody gave me some cotton candy, and I washed it, and I’d rather not talk about what happened after that.',
    titles: ['I wash my food', 'A tragedy, in pink', 'Cotton candy is a ghost'],
  },
  {
    text: 'It isn’t a mask. I get asked about it a lot, and I don’t mind, but I do notice that after they’ve asked, people go and count their spoons.',
    titles: ['It isn’t a mask', 'The raccoon behind the mask', 'I have never even seen a spoon'],
  },
  {
    text: 'I went to put something away in my shed and the shed was full, so now I have a second shed. I should probably find out whose it was.',
    titles: ['My shed’s full', 'How I doubled my property', 'I own all of the sheds'],
  },
]
export const draft = (index: number): Draft => DRAFTS[index] ?? madeUpDraft(index - DRAFTS.length)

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

/** How they say hello, in the first few. */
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

const REGIONS =
  'FR ES DE IT PT JP NL SE PL TR GR KR FI GB CN CZ HU IS RO VN BR AR MX CA AU NZ IN IE NO DK BE CH AT EG MA NG KE ZA GH SN ET TZ UG RW CM CI ML TN DZ LY SD ZM ZW BW NA MZ AO MG MU SC CL CO PE VE EC BO PY UY CR PA GT HN SV NI CU DO HT JM TT BS BB BZ GY SR FJ TO WS PG SB VU KI NR TV PW FM MH ID PH TH MY SG KH LA MM BD LK NP BT MV PK IR IQ SY JO LB SA YE OM AE QA BH KW IL PS CY MT GE AM AZ KZ UZ TM KG TJ MN TW HK MO UA BY MD BG RS HR BA SI SK MK AL ME LT LV EE LU LI MC AD SM VA GL FO AX GI JE GG IM BM KY AI MS TC VG AG DM GD KN LC VC AW CW SX PF NC WF CK NU TK NF GU AS MP PR VI GF GP MQ RE YT PM SH FK GS IO CC CX AQ BV HM TF UM CV ST GQ GA CG CD CF TD NE NG BF BJ TG LR SL GN GW GM MR EH SO DJ ER KM MW LS SZ'.split(
    ' '
  )
const ISLES = ['North', 'South', 'Upper', 'Lesser', 'Old', 'New', 'Greater', 'Outer']
const NAMES = [
  'Pell',
  'Brindle',
  'Vostrania',
  'Marrow',
  'Tansy',
  'Quill',
  'Osk',
  'Fennimore',
  'Dunlin',
]
let regions: Intl.DisplayNames | null = null
/** Somewhere to open next. Once the map runs out, he's found some more. */
export const place = (index: number) => {
  const code = REGIONS[index]
  if (code) {
    regions ??= new Intl.DisplayNames('en', { type: 'region' })
    return regions.of(code) ?? code
  }
  const over = index - REGIONS.length
  return `${ISLES[over % ISLES.length]} ${NAMES[Math.floor(over / ISLES.length) % NAMES.length]}`
}

export type Tone = {
  name: string
  opens: string[]
  more: string[]
  flattered: string[]
  bluffed: string[]
}
/** How each sort of company is on the phone. */
export const TEMPERS: Record<Temper, Tone> = {
  rushed: {
    name: 'Sounds like they’re walking',
    opens: ['Hi, I’ve got about a minute. We’d like our logo on your site. Here’s the number.'],
    more: [
      'Fine, sure, whatever gets me into this elevator.',
      'I really do have to go. How about this?',
    ],
    flattered: ['That’s nice, but I’m on some stairs.'],
    bluffed: ['Everyone’s calling everyone. OK, here.'],
  },
  vain: {
    name: 'Keeps mentioning the logo',
    opens: ['We’ve all been saying how good our logo would look next to your raccoon.'],
    more: [
      'You drive a hard bargain for somebody with a bin review column.',
      'For the front row? Fine.',
    ],
    flattered: [
      'You noticed the curve! Nobody ever notices the curve.',
      'Go on. What else do you like about it?',
    ],
    bluffed: ['They wouldn’t. With THAT logo?'],
  },
  loaded: {
    name: 'You can hear a boat',
    opens: [
      'We’ve got some budget left over and it’s nearly the weekend. Name a number, or I will.',
    ],
    more: ['Sure, it’s not my money.', 'I’ll just move a zero over from the other pile.'],
    flattered: ['Ha! You’re funny. Is that a real raccoon?'],
    bluffed: ['Then we’ll just have to spend more than them, won’t we?'],
  },
  careful: {
    name: 'You can hear a calculator',
    opens: ['Our research says your visitors are 40% cursors. We can offer this.'],
    more: [
      'I’d have to take that to a committee. The committee’s me. All right.',
      'That’s the top of the spreadsheet.',
    ],
    flattered: ['I’m not sure what to do with a compliment. I’ll put it under “other”.'],
    bluffed: ['I’m going to need to see that in writing.'],
  },
}

/** What they say when they'd have hung up on anybody else. */
export const FINALLY = [
  'For you I’ll stay on the line. But that’s the most I can do.',
  'I’d have hung up on anybody else. That’s my final offer.',
  'You know people, so I’ll be polite. This is as high as it goes.',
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

/** What he puts a tax on, one after another. */
export const TAXED = [
  'windows',
  'dogs',
  'umbrellas',
  'Tuesdays',
  'doorbells',
  'second helpings',
  'whistling',
  'stairs',
  'birthdays',
  'gardens',
  'sitting down',
  'shortcuts',
  'soup',
  'having a cousin',
  'shade',
  'hats',
  'waving',
  'ponds',
  'lying in',
  'spare rooms',
  'long walks',
  'opinions',
  'porridge',
  'left turns',
  'good weather',
  'borrowing',
  'balconies',
  'nicknames',
  'ladders',
  'being early',
  'bookshelves',
  'puddles',
  'picnics',
  'being late',
  'chimneys',
  'secrets',
  'bicycles',
  'naps',
  'echoes',
  'thank yous',
]
/** Days that are about him now. */
export const HOLIDAYS = [
  'Rummage Day',
  'Rummage Eve',
  'Founder’s Morning',
  'Scarf Thursday',
  'the Feast of the Mug',
  'National Refresh Day',
  'Rummage’s Birthday',
  'Rummage’s Other Birthday',
  'Bin Sunday',
  'the Day of Looking at Photos',
  'Statue Monday',
  'the Quiet Minute, which is an hour',
  'Thank You Rummage Day',
  'You’re Welcome Day',
  'Second Rummage Day',
  'Ringed Tail Week',
  'the Festival of Arrows',
  'Lantern Day',
  'the Anniversary of the First Visit',
  'Clean Paws Friday',
  'Loyalty Saturday',
  'the Long Parade',
  'Rummage Remembered, although he’s fine',
  'Clapping Day',
]
/** What there is to sell that isn't his. */
export const PUBLIC = [
  'The duck pond',
  'The swimming pool',
  'The town clock',
  'The north bridge',
  'The bandstand',
  'The post office',
  'The good playground',
  'The bus station',
  'The town hall roof',
  'The lighthouse',
  'The rose garden',
  'The fire engine',
  'The museum’s whale',
  'The railway',
  'The night bus',
  'The market square',
  'The south bridge',
  'The hospital car park',
  'The streetlights',
  'The cricket pitch',
  'The reservoir',
  'The school field',
  'The beach',
  'The other playground',
  'The ambulances',
  'The view from the hill',
  'The allotments',
  'The harbour',
  'The tap water',
  'The benches',
  'The botanical garden',
  'The mountain',
  'The hospital',
  'The river',
  'The coast road',
  'The stars, for viewing purposes',
]
/** Where he goes for more of it. */
export const TOWNS = [
  'Lower Fernwick',
  'Upper Fernwick',
  'Port Ansel',
  'Dunmarrow',
  'Saint Odd',
  'Kettleby',
  'Marrow Bay',
  'New Vostra',
  'Old Vostra',
  'Brackenholt',
  'Tolley',
  'Great Tolley',
  'Hush',
  'Pell Harbour',
]
