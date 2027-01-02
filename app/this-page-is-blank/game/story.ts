import type { Mood, Nerve, Who } from './types'

/**
 * What really happened, so that nothing here ever fights it:
 *
 * Rummage has done all of this before. Somebody helped him then as well, he took over the earth, and
 * that somebody wiped the page to stop him. They put up a line of text so nobody would start it
 * again. All he could do from inside was rub one word off it.
 *
 * How it goes, roughly in thirds. First he's making friends, and it's real: we're helping him with his
 * site. Then he sees what there is to be made out of it, and out of us, and by the end of that the
 * site's as good as it's ever going to be. Then the site isn't enough.
 *
 * How he talks. He's a host. He over-explains, he wanders off, and he appraises everything he sees,
 * out of five bins. He calls you partner. It's "we" for a long time, and then it's "me", and by the
 * end he's stopped calling you anything. He's funny all the way down. That's what's wrong with him.
 */

/** The word that's gone. It's drawn as a smudge until the very end, when it comes back. */
export const WORN = '[worn]'
export const WORN_WORD = 'intentionally'
export const SIGN = `This page is ${WORN} blank.`

/** What he says when these are bought is the story, so it's said so that nobody can miss it. */
export const BEATS = new Set([
  'title',
  'box',
  'blog',
  'giftshop',
  'headlines',
  'help',
  'dark',
  'rivals',
  'table',
  'sequence',
  'screen',
  'mayor',
  'treasury',
  'techco',
  'selloff',
  'overseas',
  'oil',
  'president',
  'papers',
  'compulsory',
  'forest',
  'neighbours',
  'election',
  'crown',
])

type Said = string | [string, Mood]

/** How many presses it takes him to ask for help. There's nothing to buy, or anywhere to, until then. */
export const ASKS_AT = 12
/** Said out loud, because the list turns up when he gets to the end of the question. */
export const ASKING =
  'You wouldn’t want to help me fix it up, would you? You press the button, people turn up, and we spend that on making it nice. I’ve got half a biscuit here with your name on it.'

/** How many presses it takes for him to say anything. It's only the page until then. */
export const HE_SPOKE_AT = 3
/** By how many times the button has been pressed. */
export const WAKING: Record<number, Said> = {
  [HE_SPOKE_AT]: [
    'Hello? Is somebody there? You’re the first person who’s pressed that in ages!',
    'glad',
  ],
  7: 'Sorry, hi, I’m Rummage. I look after this website, or I would if there was any of it left. I’m a raccoon, if that wasn’t obvious from my handwriting.',
  [ASKS_AT]: ASKING,
}

/** He says one of these whenever nothing else is going on. Each set runs out before the next. */
export const MUSINGS: Record<string, string[]> = {
  start: [
    'I’ve been thinking about what to call you, and I’d like to go with “partner”. If you hate it, press the button. …OK, partner it is.',
    'You’re good at that button. I’ve seen people press it and you can tell their heart’s not in it.',
    'The biscuit’s still here, by the way. I haven’t touched it. I’ve looked at it, but I think that’s allowed.',
    'I rate most things out of five bins. This evening’s a four so far, and it’s only a four because my foot’s asleep.',
    'Do you have a favourite spoon? Mine’s got a boat on the handle. I’m not trying to make you jealous, I just think it’s a good way to get to know somebody.',
    'My mother always said that a home is just a hole with good people in it. She was talking about an actual hole.',
    'I’ll be honest, I was worried you’d be a dog. No offence to dogs. It’s just that they get so excited, and then nothing gets built.',
  ],
  growing: [
    'Somebody visited just now and stayed for almost a full minute. I didn’t say anything to them, I just stood really still and enjoyed it.',
    'I told my cousins about you. They’d like to know if you’re real, and whether you have a garage.',
    'I’ve started a scrapbook of everybody who’s come to the website. It’s mostly descriptions of cursors.',
    'If you ever get tired you can put your feet up on my tail. It’s an honour, I don’t offer it to people. I’ve got a cousin who’s been asking for years.',
    'I washed the half a biscuit so it’d be fresh for you, and it has sort of… gone. I’m going to find you a better one.',
    'I used to think the best sound in the world was a lid coming off in one go. Now I think it’s that little click you do.',
    'It’s funny, I’ve got a shed full of things and I never once thought to show them to anybody. You did that.',
    'A person sent us a message that just said “lol”. I’ve looked it up and I think they might be drowning, so I wrote back straight away.',
  ],
  helping: [
    'Our first dollar! I’ve put it in a jam jar, and I’ve told the jam jar what it’s for.',
    'If this goes well, I’d like to get you a chair. A proper one, with a back. What sort of back do you have?',
    'I keep thinking somebody’s going to come and tell us to stop having such a nice time.',
    'My cousins came by to see the website. They were really quiet, and then one of them asked if I did it by myself, and I said no, I’ve got a partner.',
    'I’ve started wearing the scarf indoors. Gus says it makes me look like I own a gallery.',
  ],
  earning: [
    'I counted our money twice last night. It was the same both times, but it felt better the second time.',
    'I hope you don’t mind, but I’ve put you down as “equipment” on one of the forms. It’s only for the tax.',
    'You’re not getting tired, are you? I only ask because I’ve seen the numbers for when you stop, and I didn’t enjoy them.',
    'A man from the paper asked who built all this, and I said I did. It just came out! I’ll bring you up next time, if there’s room.',
    'Do you think people like the website, or do you think they like me? You don’t have to answer. You can if it’s the second one.',
    'I walked past the good bin today, the one behind the bakery, and I just kept on walking. I don’t know if I’m proud of that or not.',
    'Somebody offered to buy the mug, the original one. I said it wasn’t for sale. Then I asked how much.',
    'I had a dream where everybody in the world came to the website at the same time, and nobody had to queue.',
    'You know what I like about you? You see a thing, and you make it bigger. Not everybody does that.',
    'Brenda says we shouldn’t charge nine dollars for a mug. I said Brenda, who’s the raccoon on the mug?',
  ],
  gleaming: [
    'I took your name off the bottom of the page. It’s nothing personal, it was just spoiling the line.',
    'Somebody asked me who does all the work around here, and I told them it’s complicated.',
    'I did promise you a chair, didn’t I? I found one, it’s beautiful. I’ve been sitting in it.',
    'I worked out what you’d cost if I had to pay you. Then I had a little lie down, and then I threw the paper away.',
    'Honestly, I’d live in this website. I do live in this website. I’d buy a second one next door.',
    'I looked at some of the other websites last night, just out of curiosity, and I felt sorry for them.',
    'People have started lowering their voices when they come in. Did you notice? I didn’t ask them to do that.',
    'I still think about that half a biscuit sometimes. I could have any biscuit I want now, and I’ll tell you something, they’re all whole.',
    'It’s nearly finished, isn’t it? I keep walking round it trying to find something else that’s wrong.',
    'When a thing’s perfect, what are you supposed to do with your hands?',
  ],
  town: [
    'I’ve been shaking so many hands. I wash mine after, of course, but I’d wash them anyway, it’s a raccoon thing.',
    'You can see right into everybody’s kitchens from up here. There’s one with a really good fruit bowl.',
    'I told a man I’d fix his road and he cried. I haven’t looked into roads yet, but wasn’t that nice of him?',
    'They named a bin after me! Well, I named it. But they had to use the name, it was on the form.',
    'I’d like you to stop calling it “our” website in meetings. It confuses people, and they start asking who you are.',
  ],
  smoke: [
    'I don’t smell anything. If you smell something, write it down, put it in an envelope, and keep the envelope.',
    'The birds have moved out of the valley. I’ve decided to take it as a compliment, they must’ve thought it was getting too fancy.',
    'I used to go through people’s bins to find out what they wanted. Now they just have to tell me, there’s a form.',
    'You’ve gone a bit quiet. I hope you’re not reading anything.',
    'I gave the ducks a very generous settlement, and then I gave them a deadline.',
    'The school’s asked for its roof back. I sent them a poster of a roof, a good one, with me on it.',
    'I don’t dream any more. I think I’ve got everything I used to dream about, so there’s nothing on.',
  ],
}

export const FRIEND_NAMES: Record<Who, string> = {
  pigeon: 'Gus',
  mole: 'Doris',
  frog: 'Kevin',
  goose: 'Brenda',
  rabbit: 'Turnip',
  parrot: 'Sal',
  cat: 'Pim',
  dog: 'Biscuit',
  magpie: 'Dot',
  owl: 'Olive',
}

/** What they say on their first day, while there's a site, once there's a world, and at the end. */
export const FRIEND_LINES: Record<Who, { hello: string; site: string[]; world: string[] }> = {
  pigeon: {
    hello: 'Gus, Morning Post, formerly. I can type forty words a minute, but it’s all one key.',
    site: [
      'Word on the ledge is that this place is going somewhere.',
      'I’ve got a source who says the mug isn’t his. My source is the mug.',
      'A visitor told me she’d only come in to get out of the rain. I’m running it on Sunday.',
      'I’m working on something big. It’s a sandwich, but there’s a story in it.',
    ],
    world: [
      'He says there’s no smoke. I flew through it to get here.',
      'Who had this page before us? I’m only asking because nobody will say.',
      'I found the old file on this website. Somebody shut it down on purpose, and he was inside.',
      'It’s all happened before. A person just like you, a list just like yours.',
    ],
  },
  mole: {
    hello:
      'Doris. I’ll be underneath. If you hear knocking, that’s me, and if it stops, that’s lunch.',
    site: [
      'Who put this in? Honestly. Who puts a thing in upside down and then paints it?',
      'I can’t see a thing, love, but I can feel when a website’s not level.',
      'I found a lovely bit of pipe today. No idea what it was doing in a website.',
      'You want to stop leaning on that button. I’m not saying it’ll go. I’m saying I’d hear it first.',
    ],
    world: [
      'There’s old foundations under here. Somebody’s built on this spot before.',
      'I’ve dug under this town all my life and it never used to taste of petrol.',
      'He’s asked me to put a door in, with the lock on the outside.',
    ],
  },
  frog: {
    hello: 'I’m Kevin. I eat adverts. It’s not a skill, it’s more of a situation.',
    site: [
      'That one tasted of car insurance.',
      'People ask if I read them first. I do not.',
      'I had a hat advert earlier and I can still feel the hat.',
    ],
    world: [
      'The pond’s on fire. I don’t want to make a fuss about it, but it’s where I keep my family.',
      'I used to like the taste.',
    ],
  },
  goose: {
    hello:
      'Brenda. I run the shop now. You don’t need to know how I got the last job, or why it ended.',
    site: [
      'A man asked if we did refunds. He’s fine. He’s going to be fine.',
      'Stock’s in, and it’s alphabetical, and if anybody moves it I’ll know.',
      'I’ve told him nine dollars for a mug is daylight robbery. He wrote it down.',
    ],
    world: [
      'I’ve had a letter saying I’ve been replaced by a town.',
      'They’re children, in that warehouse. I saw the photos before he took them down.',
    ],
  },
  rabbit: {
    hello:
      'Turnip. I know what you’re thinking, and I had my breakfast before I came. I’ve signed something.',
    site: [
      'That’s forty carrots I’ve picked and I’ve not had one. Ask me how I’m getting on. Don’t, actually.',
      'You can hear them growing, if you put your ear down. You can hear me as well. I’m asking them to hurry up.',
      'He’s dressed the scarecrow up as him, and I’ve told it things I’ve never told anybody.',
    ],
    world: [
      'There used to be a hedge here. I was born in that hedge.',
      'The soil’s gone quiet. It never used to be quiet.',
    ],
  },
  parrot: {
    hello: 'Sal! Sal! Best agent in the business! Best agent in the business!',
    site: [
      'They said it’s their final offer. Final offer! It’s never the final offer.',
      'I told them Pepsi called. Pepsi called! Pepsi did not call.',
      'I got them up to double and then I bit the phone. It’s a technique.',
    ],
    world: [
      'He has me ringing people at night now. Night now. I don’t like what he has me say.',
      'Nobody picks up any more. They just breathe.',
    ],
  },
  cat: {
    hello: 'Pim. I do the pictures. Don’t look at the camera, and don’t look at me either.',
    site: [
      'I’ve taken another one. It’s better than he deserves.',
      'The light was perfect, so naturally he blinked.',
      'He asked for “more majestic”. I’m a cat. I know what majestic looks like, and it isn’t holding a salad.',
    ],
    world: [
      'He wants the queues left out of the pictures. There isn’t anything else in the pictures.',
      'I’ve started keeping the ones he tells me to throw away.',
    ],
  },
  dog: {
    hello: 'HI! I’m Biscuit! Is this the button? Can I press it? I’m already pressing it!',
    site: [
      'I pressed it nine hundred times today and every one was my favourite!',
      'A visitor! And another visitor! And the first one again!',
      'He gave me a biscuit once. Well, he gave me half. It smelled like it was meant for somebody.',
    ],
    world: [
      'People used to wave when I pressed it. Now they just look down.',
      'Is he still a good boy? I’d like somebody to check.',
    ],
  },
  magpie: {
    hello:
      'Dot. If it’s gold and it’s on the page, I’ve already got it. If it’s your ring, then no, I haven’t.',
    site: [
      'I found one of the lucky ones behind the photos. I’d been sitting on it for a while, to see if it’d hatch.',
      'He asked me to stop bringing him spoons, and then he asked me which shop.',
      'Everything in here’s shiny now, and I honestly don’t know where to look.',
    ],
    world: [
      'He’s got a gold paddle and a gold chair, and I don’t want any of it. I’m worried I might be ill.',
      'I went through his pockets. It’s all other people’s names.',
    ],
  },
  owl: {
    hello:
      'Olive. I’ve got a torch and I know where the seats are, so if people are lost I’ll bring them in.',
    site: [
      'I brought a family over from the duck website. They keep asking me where the ducks are.',
      'There’s a man who comes for the bus times. I didn’t like to say, so I’ve been telling him what I can remember.',
      'It’s very dark in those other websites now. I’m an owl, and I still take the torch.',
    ],
    world: [
      'I walked past the ones he shut. Somebody’s been leaving flowers.',
      'They don’t ask me where the seats are any more. They ask me where the door is.',
    ],
  },
}

/** When there's something he'd like you to know about how things work. */
/** What he says the first time he has each of them. */
export const FED: Record<string, string> = {
  radish:
    'It’s HOT. Partner, it’s so hot, I can’t stop pressing it! Look at my paws! They’re not even listening to me!',
  carrot:
    'Everything’s gone fast! Has everything gone fast? I’ve said this sentence already. I’m waiting for it to catch up.',
  berry:
    'There’s such a lot of sugar in those. I’ve just told the Refresh button a secret and I’d do it again.',
  corn: 'It was only warm in here because of all the excitement! Nobody panic. It’s lunch.',
  wheat:
    'I left a trail of it up to the shop, and I don’t know who I was expecting, but they’ve ALL come.',
  tomato: 'Throw one! Go on! It’s our website, partner, who’s going to stop us?',
  sunflower: 'Oh, look at that. Everything’s gone gold. I look very handsome in this.',
  pumpkin:
    'I ate a whole one, so now I don’t know what I’m doing. Buy something, and I’ll probably bring too many.',
  bread:
    'I took it to the staff room. I’ve never seen anybody move that fast, and one of them’s a mole.',
  jam: 'It’s so sticky that whatever I have next is going to be here for a while.',
  soup: 'I’ve had second helpings of everything that’s going on. It’s the same as starting again, but with a spoon.',
  cake: 'It’s a party! I don’t know what’s in it. I don’t think anybody’s ever known.',
}

export const HINTS = {
  double:
    'When you’ve got ten of something, all of them are worth double! It’s the same at 25, and at 50, and at 100. There’s a little line on the list that fills up. I don’t know who decided on ten, but I’ve sent them a card.',
  hold: 'If you hold the button down it’ll look after itself, you know. Go on, put your arm down.',
  hot: 'This one’s what everybody’s talking about this week! I’ve put a red label on it. If we get it written first, we’ll be the most popular website in the bakery.',
  his: 'You looked busy, so I wrote a post for you! People like yours more than mine, so have a go at the next one.',
  draft:
    'That’s a whole post! Now it needs a headline. The truth’s always safe, and the other two are more like a night out.',
  cash: 'That’s real money! There’s a new tab for it over on the right. Keep some of it back, though, because the really nice things for the website are going to want paying for.',
  tax: 'You can put a tax on anything! It’s over in Business, and it takes a bit off everybody for as long as they’ve got anything. Votes pay for it, so really they’re doing it to themselves.',
  selloff:
    'People keep asking what the duck pond’s worth. Have a look in Business, there’s a list. You spend a few votes to get it past everybody, and then the money’s just ours.',
  asleep:
    'Somebody’s nodded off down there. Give them a click to wake them up, or a treat if you’re feeling generous.',
  broke:
    'Something’s come loose! It’s the bit with the tape round it. Everything earns less until somebody puts it right.',
  thirsty:
    'Something on the farm’s gone droopy! It stops growing when it’s thirsty, and if nobody gives it a drink for a minute or so, that’s that.',
  ripe: 'There’s one ready! Pull it up before it goes over. Then it’s mine to eat, partner, and I’ve got a feeling about these.',
  withered:
    'We’ve lost one. It’s only a seed’s worth, partner, but I’ve said a few words over it. Clear it out and have another go.',
  soldout: 'We’ve sold out of something! Have a look in Business and order some more in.',
  reload:
    'Did you just refresh the actual page? Partner, that’s a visitor. That counts. I’m counting it.',
  battle:
    'Each of them does one thing that nobody else’s does, and there’s only room to run three. Swap them round whenever you like! And if somebody’s got one we want, we can always go round and play them for it.',
  lost: 'They’ve got one of ours! Don’t worry, partner, they always come back for another go, and I’ve written down where they live. We’ll have it back.',
  nan: 'She wouldn’t take anything off us. She said keep it, love, and come back when you’ve had something to eat. Let’s go again. I think I know what she’s going to do.',
  perk: 'Somebody’s ready to learn something! Have a look in Friends and pick which. They learn one new thing for every level, so I’d think about it, but not in front of them.',
  solo: 'They don’t need either of us now! They’ll do the whole job by themselves and you won’t have to look at any of it. If you miss it, you can always ask for it back.',
  unrest:
    'Some people have gone off me! That’s unrest, and it means fewer visits. It’s up at the top there. Press it to see what they’re cross about, and you can pay to put it right whenever you like.',
  votes:
    'You can’t win it all with speeches. Visits pay for rallies, and those win votes every second. There’s a quicker way with cash, but people don’t love it.',
  speech:
    'There’s a crowd waiting for you to tell me what to say. The bigger the promise, the more votes, and they only find out later.',
}

// ————————————————————————————————————————————————— the most visited website in the world

/** It belongs to a tortoise called Nan, and she's never once thought of it as a website. */
export const TABLE = {
  won: 'We’re number one! Everybody in the world, partner, in my website, at the same time. She sent me a card. It says “well done, love”, and there’s a recipe in it for soup. I’ve had it tested.',
}

/** The ones worth beating. What they say to start with, when they win a round, and when they lose one. */
export const BOSSES: Record<
  string,
  { name: string; best: string; hello: string; up: string; down: string; end: string; won: string }
> = {
  pictures: {
    name: 'The Moon, Nightly',
    best: 'Best at Pictures',
    hello: 'I’ve got until it comes up, and then I’ll have to go.',
    up: 'It’s very bright tonight. That helps.',
    down: 'Oh. I think a cloud went over.',
    end: 'Eleven years, and I never missed one. You’ll remember to look up, won’t you?',
    won: 'He asked if I’d remember to look at it. I said partner, I’ll do better than that, I’ll put my name on it.',
  },
  news: {
    name: 'The Vostrania Evening Post',
    best: 'Best at News',
    hello: 'We’ve a page to fill by six. Let’s make it this.',
    up: 'That’ll go on the front.',
    down: 'We’ll put that one on page nine.',
    end: 'Stop the press. No, really, you can stop it now. It’s yours.',
    won: 'They wrote a lovely piece about losing to us, and I’ve only had to change who it’s about.',
  },
  town: {
    name: 'The Town Hall',
    best: 'Best at Town',
    hello: 'Take a ticket, and somebody will lose to you shortly.',
    up: 'That’s been approved.',
    down: 'You’ll need to fill in a form about that.',
    end: 'Well, that’s gone through. The keys are in the second drawer.',
    won: 'I’ve got the keys to the Town Hall! There’s a big chair in there with nobody in it. I only sat in it for a bit.',
  },
  shops: {
    name: 'Half Price Sofas',
    best: 'Best at Shops',
    hello: 'You’re in luck. It has to end on Monday.',
    up: 'Everything must go, mate. Starting with yours.',
    down: 'That one was only half price anyway.',
    end: 'It’s ended. The sale’s actually ended. I don’t know what to do with my hands.',
    won: 'He’s let me have the lot for nothing, which he says is his best offer ever, and that he’ll have to go home and lie down.',
  },
  nan: {
    name: 'The Kitchen Table',
    best: 'The biggest website in the world',
    hello: 'Morning, love. Kettle’s on. I’ve never played this, so you’ll have to show me.',
    up: 'Oh, was that a good one? I just liked the picture.',
    down: 'Well played! Everybody clap. Has somebody popped out? There’s a chair going.',
    end: 'Well. I’ll wash up, shall I? Mind how you go, everybody.',
    won: '',
  },
  weddings: {
    name: 'Everybody’s Weddings',
    best: 'Third biggest in the world',
    hello: 'We’ll be gentle. It’s somebody’s big day. It always is.',
    up: 'That one’s getting framed.',
    down: 'Somebody get a tissue.',
    end: 'You’ll look after them, won’t you? There’s eleven million, and every one of them’s smiling.',
    won: 'Eleven million happiest days of people’s lives, and not one of them looked at the bill. I love weddings.',
  },
  today: {
    name: 'What Happened Today',
    best: 'Second biggest in the world',
    hello: 'We’ve checked you out. Twice.',
    up: 'As we said would happen.',
    down: 'We’re going to need a second source on that.',
    end: 'It’s true, then. We’ll say it once more, so it counts.',
    won: 'From now on, what happened today is whatever I say when I get up. I don’t get up till about nine at night, so there’s time.',
  },
  everything: {
    name: 'The Shop With Everything',
    best: 'As big as they come',
    hello: 'We knew you were coming. It’s on the van.',
    up: 'People who lost to that also lost to this.',
    down: 'We’ll be wanting that back in its original box.',
    end: 'You’ve got everything, then. There’s no form for that.',
    won: 'That’s all of them. There’s no website left that’s bigger than mine, and I went round the back to check.',
  },
}

// ————————————————————————————————————————————————— the campaign

export const SPEECHES: { crowd: string; options: [string, string, string] }[] = [
  {
    crowd: 'The people of Dock Street, whose road has a hole in it',
    options: [
      'I’ll fill in the hole',
      'I’ll build you a new road, with a lake',
      'There was never a hole',
    ],
  },
  {
    crowd: 'Teachers, who’d like their roof back',
    options: [
      'I’ll look into the roof',
      'Every school gets two roofs',
      'Children learn better in the rain',
    ],
  },
  {
    crowd: 'Nurses, at the end of a night shift',
    options: [
      'I’ll buy you some chairs',
      'I’ll double your pay by Friday',
      'I’ve cured everything, go home',
    ],
  },
  {
    crowd: 'The Little Brindle Duck Society',
    options: ['I won’t drill on Sundays', 'The ducks will all get shares', 'What ducks?'],
  },
  {
    crowd: 'Factory workers, whose factory has moved to Vostrania',
    options: [
      'I’ll send you each a letter',
      'You’ll all be managers by spring',
      'You still work there, check again',
    ],
  },
  {
    crowd: 'Pensioners, who remember a website like this one',
    options: [
      'I’ll keep the heating on',
      'Nobody will ever get old again',
      'You’re remembering it wrong',
    ],
  },
  {
    crowd: 'Farmers, whose cows have started coughing',
    options: [
      'I’ll buy the cows a fan',
      'I’ll give every cow a doctor',
      'That’s just how cows talk',
    ],
  },
  {
    crowd: 'Students, holding a very large banner',
    options: ['I’ll read the banner', 'University’s free, and so is lunch', 'I wrote that banner'],
  },
  {
    crowd: 'Fishermen, who’ve been catching mostly oil',
    options: [
      'I’ll have the harbour cleaned',
      'I’ll have the sea replaced',
      'Oil’s a kind of fish',
    ],
  },
  {
    crowd: 'A town that hasn’t seen the sun since March',
    options: [
      'I’ll turn one chimney off',
      'I’ll build you a second sun',
      'It’s night, and it always has been',
    ],
  },
]

/**
 * Everything people are angry with him about, what they do about it, and what it'd take to put it
 * right. `size` is how much of the unrest it is once everybody's heard.
 */
export const CAUSES: Record<
  string,
  { about: string; size: number; what: string; listen: string; crush: string }
> = {
  promises: {
    about: 'Broken promises',
    size: 0.3,
    what: 'They’ve brought a list of everything you promised. It’s two pages long, and somebody’s drawn the lake.',
    listen: 'Keep a few promises',
    crush: 'Promise them another lake',
  },
  bribes: {
    about: 'Bribes',
    size: 0.3,
    what: 'Somebody’s stuck a brown envelope to the office door, with a photo of who it went to and how much was in it.',
    listen: 'Give the money back',
    crush: 'Send them an envelope',
  },
  taxes: {
    about: 'Taxes',
    size: 0.2,
    what: 'They’ve come with their windows bricked up and their dogs in disguise. One of the dogs is being a pony.',
    listen: 'Give a bit of it back',
    crush: 'Tax the marching',
  },
  sales: {
    about: 'Selling the town',
    size: 0.2,
    what: 'There are children outside with their swimming things on. Nobody’s told them, and they’re looking at you to do it.',
    listen: 'Buy the pool back',
    crush: 'Sell the pavement they’re on',
  },
  protests: {
    about: 'Protests nobody listened to',
    size: 0.3,
    what: 'They’ve pulled down one of the statues and set fire to the scarf. Some of them are very young.',
    listen: 'Go down and talk to them',
    crush: 'Send in the vans',
  },
  island: {
    about: 'Island office',
    size: 0.08,
    what: 'Forty people are outside the office with a borrowed drum. They’d like the school to have a roof.',
    listen: 'Pay for the school roof',
    crush: 'Take the drum',
  },
  overseas: {
    about: 'Overseas factory',
    size: 0.1,
    what: 'Brenda’s old staff have locked themselves inside the shop. There are candles in the window.',
    listen: 'Give the staff their pay',
    crush: 'Turn off the heating',
  },
  oil: {
    about: 'Pond drilling',
    size: 0.1,
    what: 'The whole of Dock Street is sitting in the road. They say the smoke gets into the baby’s room.',
    listen: 'Clean up the smoke',
    crush: 'Clear the road',
  },
  compulsory: {
    about: 'Mandatory visits',
    size: 0.13,
    what: 'Half the city’s burning and the other half has come to watch the website, because it’s the law.',
    listen: 'Give everybody a day off',
    crush: 'Turn the volume up',
  },
  forest: {
    about: 'Forest flyers',
    size: 0.11,
    what: 'Two hundred people have tied themselves to the trees that are left. They’ve had to share.',
    listen: 'Plant some new trees',
    crush: 'Carry on cutting',
  },
  drones: {
    about: 'Drones',
    size: 0.11,
    what: 'Somebody threw a blanket over one of the drones, and by this morning they’ve all got blankets on.',
    listen: 'Turn the drones off at night',
    crush: 'Find out whose blankets',
  },
  neighbours: {
    about: 'Invasion',
    size: 0.15,
    what: 'The hospital’s run out of beds, and people are carrying the old ones up the hill to show you.',
    listen: 'Open the hotels to them',
    crush: 'Close the hill',
  },
  election: {
    about: 'No more elections',
    size: 0.15,
    what: 'They’ve all turned up to vote anyway. They’ve brought their own pencils, and nobody’s leaving.',
    listen: 'Count the votes',
    crush: 'Turn the lights out',
  },
}

/** Once it's gone back to before he'd got a box to talk from. After that, the page hasn't met anybody. */
export const MEETS = 'Sorry, hi, I’m Rummage.'
export const WONDERS = 'Hello? Is somebody there?'

export const NERVES: Record<Nerve, string> = { 0: 'Honest', 1: 'Stretched', 2: 'A lie' }
