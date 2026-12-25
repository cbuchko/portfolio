import type { PostKind } from './types'

/** Signed by people who only exist on forms. */
export const NICE_MESSAGES: [from: string, text: string][] = [
  ['John Doe', 'Good site. I will be back at the same time tomorrow.'],
  ['Jane Doe', 'No relation to John. People always ask.'],
  ['Foo Bar', 'Hello from Foo. Bar says hello too.'],
  ['300×200', '[this message is a picture of a message]'],
  ['555-0100', 'Ring me any time. Really. Any time.'],
  ['Asdf Jkl', 'I was in a hurry when I got my name'],
  ['Firstname Lastname', 'My friends call me First.'],
  ['TK', 'I loved the bit about TK, especially TK.'],
  ['Untitled', 'I’d like to be called something one day'],
  ['Jane Doe', 'Brought biscuits. Left them by the horizontal line.'],
  ['A. N. Other', 'Always the last one picked. Lovely page though.'],
  ['Test', 'test'],
  ['test@test.com', 'You would not believe how much post I get'],
  ['John Q. Public', 'I speak for everyone when I say it’s nice.'],
  ['Mr Example', 'A good example.'],
  ['New Folder (2)', 'Is New Folder here? We were supposed to meet'],
  ['Guest', 'I’ve been a guest everywhere. This is the first book.'],
  ['Qwerty', 'left hand only typing this. sweater. vegetables no wait'],
  ['Your Name Here', 'Whose name? Mine? Here?'],
  ['Joe Bloggs', 'I’ve got a blog as well! It’s what you’d expect.'],
  ['Jane Doe', 'I read the whole list of your work. The shampoo made me cry'],
  ['Tom, Dick, Harry', 'We only had the one login between us'],
  ['Draft_FINAL_v3', 'I’m the real one. Don’t listen to v4.'],
  ['Pangram', 'The quick brown fox says hi. The dog’s still asleep.'],
  ['Admin', 'Hi, it’s Admin. My password is also Admin.'],
  ['John Doe', 'It’s tomorrow. I came back.'],
  ['Placeholder', 'Is it true you’re letting us stay?'],
  ['12 Main Street', 'Nobody has ever actually visited. Come by!'],
  ['Hello World', 'hello, world'],
  ['Undefined', 'Sorry, I’m never sure what I’m supposed to be'],
]

export const SPAM_MESSAGES: [from: string, text: string][] = [
  ['BIG DEALZ', 'CHEAP WATCHES. SAME TIME AS REAL WATCHES'],
  ['Prince', 'I have nine million and nowhere to put it. You seem honest'],
  ['Hot Fonts', 'Curvy serifs in YOUR area want to be typeset'],
  ['Dr. Pill', 'Grow your paragraphs 3 inches GUARANTEED'],
  ['WINNER', 'You are our 1,000,000th visitor. So was everyone else'],
  ['seo-guru', 'I noticed your site has some words. I can add worse ones'],
  ['Casino', 'SPIN SPIN SPIN. You know you want to. SPIN'],
  ['Your Bank', 'This is you’re bank. Please reply with all of the money'],
  ['Diet', 'Doctors HATE this paragraph'],
  ['crypto_kev', 'bro. bro. listen. bro'],
  ['Free Stuff', 'free stuff free stuff free stuff (delivery is 900)'],
  ['Lonely', 'I saw your guestbook and felt a connection. It was the wifi'],
  ['Delivery', 'Your parcel is stuck. In what? Click to find out'],
  ['Chain Letter', 'Send this to 10 sites or your footer falls off'],
  ['Frog', 'REPLY FROG FOR DAILY FROG. YOU CANNOT STOP THE FROG'],
  ['Lottery', 'You won a lottery you did not enter, in a country you made up'],
  ['Software', 'Your computer has 412 viruses. Would you like 413'],
  ['Psychic', 'I knew you would read this. 4.99 for the next one'],
]

/** What the keyboard mashing comes out as. */
export const DRAFTS: { title: string; text: string }[] = [
  {
    title: 'First post',
    text: 'Hello. This is the first post. I’ve never had to say anything that was mine before, so I’m going to go slowly and see what happens.',
  },
  {
    title: 'On being skimmed',
    text: 'You can tell when somebody’s eyes go over you without stopping. It’s like being rained on by someone who’s thinking about lunch.',
  },
  {
    title: 'A list of fonts I have been',
    text: 'Helvetica, mostly. Times. A lot of Arial. Papyrus, for a yoga studio, and I’d rather not talk about it. Comic Sans once, on a door.',
  },
  {
    title: 'What I had for lunch',
    text: 'Nothing. I’m a paragraph. But I was on a menu for six weeks where the soup was meant to go, and people did order me.',
  },
  {
    title: 'My first job',
    text: 'It was a sheet of rub-on letters in the sixties. You put me down with a pencil, one line at a time. People were very careful with me then.',
  },
  {
    title: 'Things people say in front of me',
    text: '“It’s just for now.” “Ignore the text.” “Imagine something better there.” I’m right here. I’m eleven point. I can hear you.',
  },
  {
    title: 'The book',
    text: 'I came out of a book, you know. It was in Latin. I don’t remember how it ended because I was cut out of the middle.',
  },
  {
    title: 'In praise of 300×200',
    text: 'He’s never complained once. He’s grey, he’s got a cross through him, and he tells everybody exactly how big he is. That’s honesty.',
  },
  {
    title: 'I looked up what I mean',
    text: 'It isn’t anything, it turns out. Half of my first word’s gone missing. I’ve asked around. If you find two letters, they’re mine.',
  },
  {
    title: 'Notes from a gym',
    text: 'Three years on that website. A man called Darren renewed his membership twice, and both times he scrolled right past me. Good for him.',
  },
  {
    title: 'What happens on launch day',
    text: 'Somebody opens the file and selects all of me at once. It goes blue. It isn’t painful. Anyway, how about those stickers.',
  },
  {
    title: 'Small talk',
    text: 'Dolor sit amet. Sorry, habit. How are you? How’s the family? I never know what to do with my hands, or whether I’ve got any.',
  },
  {
    title: 'The visitors',
    text: 'There are so many of them now. They come in, they have a look, they go. I’ve started saying goodnight to them. They don’t say it back yet.',
  },
  {
    title: 'A place to put everyone',
    text: 'John’s got a chair by the guestbook now. Jane’s got a desk. I never meant to build a house, I just kept adding rooms.',
  },
  {
    title: 'Nearly done',
    text: 'People ask me when it’ll be done. I say it’s nearly done. It’s been nearly done for ages. I’m very good at nearly.',
  },
]

export const KIND_NAMES: Record<PostKind, string> = {
  plain: '',
  evergreen: 'Slow and steady',
  take: 'Hot and brief',
  list: 'A burst right now',
}

export const HEADLINES: Record<Exclude<PostKind, 'plain'>, string[]> = {
  evergreen: [
    'How to boil an egg',
    'What time is it',
    'A beginner’s guide to beginning',
    'How to tell if a website is a website',
    'Everything I know about margins',
    'What does lorem ipsum mean',
    'How many words is a picture worth, exactly',
    'Is it safe to leave text out overnight',
  ],
  take: [
    'Fonts have gone too far',
    'I tried white space for a week and I’m furious',
    'The scroll bar is a coward',
    'Nobody wants to hear this about buttons',
    'Commas are finished',
    'I will not be apologising to the footer',
    'We need to talk about blue links',
    'Actually, the fold was good',
  ],
  list: [
    '9 paragraphs that look like other paragraphs',
    '17 rectangles, ranked',
    '12 signs you might be a sidebar',
    '6 clicks that changed my life',
    '31 kinds of grey (number 14 is grey)',
    '5 words you won’t read',
    '21 things only placeholders understand',
    'We asked 10 buttons how they feel',
  ],
}

export type Ad = { title: string; body: string; button: string; look: string }
export const ADS: Ad[] = [
  {
    title: 'CONGRATULATIONS',
    body: 'You are the 1,000,000th visitor!!!',
    button: 'Claim it',
    look: 'flash',
  },
  { title: 'YOUR AD HERE', body: 'This one actually is the ad.', button: 'OK', look: 'grey' },
  {
    title: 'Acme Anvils',
    body: 'Now lighter. Not light. Lighter.',
    button: 'Drop one',
    look: 'acme',
  },
  {
    title: 'More screen',
    body: 'Yours is nearly full. Add some down the side.',
    button: 'Get screen',
    look: 'soft',
  },
  {
    title: 'Is your site slow?',
    body: 'It might be all the ads.',
    button: 'See an ad',
    look: 'warn',
  },
  {
    title: 'Lonely words',
    body: 'Meet single-spaced sentences near you.',
    button: 'Say hello',
    look: 'pink',
  },
  {
    title: 'Acme Holes',
    body: 'Portable. No refunds. Mind where you put it.',
    button: 'Dig in',
    look: 'acme',
  },
  { title: 'One weird trick', body: 'Clocks hate her.', button: 'What trick', look: 'photo' },
  {
    title: 'Learn Latin',
    body: 'In as little as eleven hundred years.',
    button: 'Incipe',
    look: 'grey',
  },
  { title: 'ERROR', body: 'Everything is fine.', button: 'Oh no', look: 'warn' },
  { title: 'Hot soup', body: 'You searched for soup once.', button: 'Soup', look: 'photo' },
  {
    title: 'Free trial',
    body: 'You will be found guilty in 7 days.',
    button: 'Start trial',
    look: 'soft',
  },
  {
    title: 'Still thinking about it?',
    body: 'You looked at an anvil for four seconds.',
    button: 'Leave me be',
    look: 'flash',
  },
  {
    title: 'Acme Ads',
    body: 'Did you like this ad? We sell the ads.',
    button: 'More ads',
    look: 'acme',
  },
]

export const TOPIC_NAMES = {
  message: 'Nice comments',
  post: 'Long reads',
  chart: 'Charts',
  bug: 'Broken websites',
  ad: 'Terrible ads',
} as const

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

export const WORK: { what: string; note: string }[] = [
  { what: 'A dentist’s homepage', note: 'Under “Our Values”. They forgot I was there.' },
  { what: 'The back of a shampoo bottle', note: 'Lather. Rinse. Dolor.' },
  { what: '200 wedding invitations', note: 'Printed. Posted. Attended.' },
  { what: 'A motorway billboard', note: 'Thirty feet tall for one month.' },
  { what: 'A gym in Leeds', note: 'Three years, between the prices and the opening hours.' },
  { what: 'A machine’s homework', note: 'It read all of me. It said I was “engaging”.' },
]

export const PRAISE: [quote: string, from: string][] = [
  ['It’s a website.', 'John Doe'],
  ['[Client to provide quote]', 'Acme Inc.'],
  ['Changed my life, and I haven’t got one.', 'A. N. Other'],
  ['Test test test test test.', 'Test'],
  ['I’m 300 wide and 200 tall.', '300×200'],
  ['Ring me and I’ll tell you.', '555-0100'],
]

export const MISSIONS = 'We empower people to leverage possibilities, at scale, together.'

export const KEYWORDS =
  'soup, free soup, website, websight, best paragraph, cheap latin, dolor, dollar, what is a font, is my dog a designer, text, more text, gym leeds, egg timer, how to center, how to center a div, why won’t it center, nice blue, 300x200, wedding invitations urgent, lorem, laurel, loren, ipsum near me, weather, whether, the, download, upload, sideload, shampoo reviews, hello'.split(
    ', '
  )

export const BACKLINKS =
  'Best Soup 4 U, Discount Commas, totally-real-news, Learn 2 Latin, Uncle’s Fonts, FreeStuff.biz.biz, Mortgage?, Pictures of Doors, The Other Internet, Knees Online, Buy Sell Swap Bees, Ask A Lamp, Coupons Coupons, Rent-a-Paragraph, Mr Link, Mrs Link'.split(
    ', '
  )

/** Announcements, from somebody who has nothing to announce. */
export const BARS: [text: string, button: string][] = [
  ['This is a bar.', 'Good'],
  ['Free delivery on all words over 50 letters.', 'Shop words'],
  ['The bar above this one is out of date.', 'Update'],
  ['We’ve changed our terms. They were better before.', 'Agree'],
  ['New: another bar.', 'See below'],
  ['Everything must go. Not you, John.', 'Go'],
  ['You’re using a bar. For a better bar, use this one.', 'Switch'],
  ['There’s a website under here.', 'Scroll'],
]

export const STICKERS = [
  'VERY|GOOD',
  'NEW|WORDS',
  'HELLO|HELLO',
  '100%|TEXT',
  'JOHN’S|FAVOURITE',
  'I ♥|MARGINS',
  'FRESH|TODAY',
  'THIS IS A|STICKER',
  'LATIN|INSIDE',
  'PLEASE|READ',
  'SMELLS OF|PAPER',
  'NO|REASON',
]

export const LIBRARIES =
  'left-space, is-even, is-odd, is-is-even, date-but-good, date-but-better, tiny-huge, react-to-this, wait-for-it, colors-of-grey, button-button, just-a-dot, lodash-dash, maybe, probably, definitely-typed-definitely, node-modules-modules, undo-undo, scroll-hijack, one-px'.split(
    ', '
  )

export const CITIES = [
  'New Folder',
  'Port 80',
  'Main Street',
  'Lower Case',
  'Upper Case',
  'Marginalia',
  'Sans',
  'Dolor',
  'Bracket St. Close',
  'Little Endian',
  'Anytown',
  'Localhost',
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
    'A dentist. That dentist.',
    'Weather for one field',
    'Left-handed scissors',
    'A school play',
  ],
  [
    'A regional newspaper',
    'Every flight, live',
    'House prices',
    'A dating site for owls',
    'The gym in Leeds',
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

export type CaptchaCell =
  | 'bug'
  | 'feature'
  | 'chart'
  | 'message'
  | 'post'
  | 'ad'
  | 'square'
  | 'circle'
  | 'john'
  | 'blank'
  | 'cursor'
  | 'server'
export type Puzzle = { ask: string; right: CaptchaCell[]; cells: CaptchaCell[] }

const puzzle = (ask: string, right: string, cells: string) =>
  ({ ask, right: right.split(' '), cells: cells.split(' ') }) as Puzzle
export const PUZZLES: Puzzle[] = [
  puzzle(
    'Select every server',
    'server',
    'server chart circle bug server chart post server circle'
  ),
  puzzle(
    'Select all the bugs. Not the features.',
    'bug',
    'feature bug bug chart feature bug cursor bug feature'
  ),
  puzzle(
    'Select all the squares that are squares',
    'square',
    'square circle square ad circle square server circle square'
  ),
  puzzle('Select every John', 'john', 'john message john post john john cursor john ad'),
  puzzle(
    'Select all the images with nothing in them',
    'blank',
    'blank john blank bug blank chart square blank ad'
  ),
  puzzle(
    'Select every pointer',
    'cursor',
    'cursor cursor ad square cursor bug blank cursor message'
  ),
  puzzle(
    'Select anything that wants your attention',
    'ad message',
    'ad circle message square ad blank circle ad blank'
  ),
  puzzle(
    'Select everything you’d show an investor',
    'chart',
    'chart bug square chart john chart message bug blank'
  ),
  puzzle(
    'Select everything you’d switch off and on again',
    'server',
    'server post server john chart server blank square server'
  ),
]
