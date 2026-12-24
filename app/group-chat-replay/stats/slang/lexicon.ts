const list = (words: string) => new Set(words.trim().split(/\s+/))

// Slang whatever the sentence. A chat still has to use it often to make the cut.
export const KNOWN_SLANG = list(`
  aight ayo ayy baddie baddies bae baka banger bangers based bestie besties blud boof bootie bougie boujee
  brah brat bro broski brodie brotha bruh bruv bubba bussin bussy chad chads cheugy chonky chud chuds chuddy
  chungus clanker clapped copium crackhead cringe crodie cuck cuh cuck dawg dawgs dank deadass deets delulu
  dingus ditto doggo dogwater dope doofus dub dubs dumbass fam famalam fanum finna fit fomo fr frfr fugazi
  gagged gassed gatekeep giga gigachad glizzy glizzies goat goated goofy goober gooch goon gooner gooners gooning
  gork gucci gyat gyatt hella highkey himbo homie homies hoss huzz icl incel jawn jit kino lads lad lfg
  lightskin lil lit looksmaxxing lowkenuinely lowkey mans menace mewing mf mfer mfers mfs mfin mid milf milfs
  mog mogged mogger mogging moid moot muzz naur ngl noob npc oof ohio ong ope opp opps peng pepega pog poggers
  pogchamp pookie poser rager rat ratchet rizz rizzed rizzler roflcopter sadge salty schizo sesh shawty sheesh
  sheila shitter shmoney shid shidded sigma simp simping simps skibidi skrrt slaps slay slop snatched soyboy
  spicy spliff squad stan stoked sus swag thicc thot ting tings trill tryna turnt twin typa unalive unc uwu
  vibin vibing vro wagwan wagwan weeb weeaboo wifey woke wylin yap yapper yappers yapping yass yeet yeeted
  yeehaw yessir yolo yuh zaddy zaza zesty zooted
`)

// Everyday words with a slang meaning, and the neighbours that give away the ordinary meaning.
export const DOUBLE_MEANING: Record<string, Set<string>> = {
  ate: list('dinner lunch breakfast food pizza chicken sushi rice burger meal eat restaurant'),
  aura: list('migraine photo reading'),
  beast: list('beauty mr mrbeast'),
  bent: list('knee knees over'),
  bet: list('i you we ill they he she much money on that it hes for to your'),
  blessed: list('god lord church bless'),
  boosted: list('shot vaccine covid booster car'),
  bread: list('loaf toast bake baked baking butter flour sourdough garlic banana sandwich'),
  bricked: list('phone laptop computer wall'),
  brutal: list(''),
  buns: list('burger burgers hot dog dogs buy grocery cinnamon'),
  cap: list('salary bottle baseball hat hats space limit market'),
  chopped: list('onion onions garlic salad vegetables veggies wood lettuce food parsley knife'),
  clapped: list('audience crowd hands'),
  clutch: list('car manual gear pedal'),
  cooked:
    list(`dinner lunch breakfast food meal meals chicken steak beef rice pasta eggs egg salmon fish recipe oven
      pan kitchen veggies potatoes meat grill home bacon delicious eat ate stove sauce`),
  cracked: list('phone screen window egg eggs rib ribs glass knuckles tooth open back'),
  demon: list('exorcist church hell slayer hunters'),
  drip: list('coffee water leak tap iv'),
  dusted: list('shelf shelves clean snow'),
  edging: list('lawn garden grass'),
  fire: list('alarm truck department station pit place wood camp burn burned burning smoke firefighter wildfire'),
  filthy: list('clean floor kitchen shower room laundry dishes'),
  flex: list('muscle time hours arrow tape'),
  fried:
    list(`chicken rice egg eggs fish food oil pan crispy deep kfc fries potatoes onion onions tofu calamari shrimp
      pickles pickle dough bacon noodles delicious eat ate stir air`),
  ghosted: list(''),
  glaze: list('donut donuts ham pottery ceramic honey cake'),
  glazing: list('donut donuts ham pottery ceramic window windows'),
  gassed: list('car tank fuel'),
  hammered: list('nail nails wood'),
  heat: list('oven miami stove weather summer hot wave pump'),
  hype: list(''),
  jacked: list('car'),
  juiced: list('orange oranges lemon lemons fruit'),
  killer: list('serial murder police whale'),
  lit: list('candle candles fire cigarette lights review literature class'),
  locked: list('door doors car keys key out house bike password account phone'),
  menace: list(''),
  nasty: list('smell cough weather storm'),
  ratio: list('gear debt golden'),
  roasted: list('coffee beans chicken potatoes veggies garlic vegetables turkey almonds oven'),
  savage: list(''),
  send: list(`me you it them him her pic pics photo photos link email text message address location money file video
      over the to us your`),
  sick:
    list(`flu fever covid cold doctor hospital medicine throwing puke puked vomit cough nausea leave work call
      called sick stomach recover better feel feeling felt getting get got throat days`),
  smoked: list('salmon meat brisket cigarette cigarettes weed joint ribs bacon'),
  snack: list('eat food hungry chips lunch'),
  stacked: list('boxes chairs'),
  tapped: list('phone card screen'),
  tea: list('drink cup green iced milk bubble bag coffee chai kettle boba mint'),
  toast: list('bread butter avocado french jam breakfast wedding speech'),
  trash: list('take out bin garbage can bag recycling pickup'),
  tweaking: list('resume code settings'),
  unreal: list('engine tournament'),
  washed: list('dishes hands laundry clothes hair car machine shower face'),
  weapon: list('gun knife police army'),
  whipped: list('cream coffee'),
  wild: list('animals animal wings card minnesota west berries bear bears'),
}

// Typing shortcuts and reactions everybody uses. They are how people type, not a group's vocabulary.
export const SHORTHAND = list(`
  aaa ab abt ah ahh ahhh aint alot alr alright anyway anyways apparently asap atleast aw aww awww bc bcs bday brb
  bruv btw bye cause cmon cn congrats convo cos coulda couldnt couldve cuz cya dang def defs didnt diff dm dms dnt
  doesnt doin dont dude dudes dunno eachother eh em eta etas ew ffs fml forsure fyi gf gfs bf bfs bff gg gj gl gm
  gn gonna goin gotcha gotchu gotta gr grats hadnt hasnt havent hbd hbu heh hehe hehehe hes hey heya hi hii hiya
  hm hmm hmmm hmu howd hows hr hrs idc idek idk idt ig ik ikr ill im ima imma imo imho info insta irl isnt itd
  itll its iv ive jeez jk jus k kay kk kms kys lemme lets lis lma lmao lmaoo lmfao lmfaoo lmk lol lols lolol
  loll lookin luv ma mb mil min mins mon msg msgs mustve mvp nah nd ne neednt nope np nvm oh ohh ohhh ok okay
  okey oki omfg omg omw oooh ooh oop oops ooo oui ow pic pics pj pls plz pm pov ppl prob probs prolly rip rly rn
  rofl sayin sec secs shes shoulda shouldnt shouldve smh sm smth sry srsly sup ta tba tbd tbf tbh td tf th thats
  thatd thatll thatve theyd theyll theyre theyve tho thru thx tix til till tmr tmrw tn tnite tonite ttyl tty tues
  thurs ty tysm u uhh uhhh uh uk ull um umm ur urs ve vid vids wanna wasnt wat wbu wdym wdyt weds werent weve
  whats whatd whatcha whens whered wheres whos whoops wknd wkend woah woo woohoo woot wont woulda wouldnt wouldve
  wow wtf wth wut wuu wya wyd xd xo xoxo xx xxx y ya yah yall yay yaya ye yea yeah yeh yep yepp yes yess yo youd
  youll youre youve yoy yr yrs yup yupp yum yummy yikes yippee hello thanks thank thankyou sorry welcome please
  goodnight morning gnight happy merry cheers haha hahah lmaooo hah ha heck damn dammit dang shit fuck fucks
  fucked fucking fuckin shits shitting bitch bitches ass omd np wooo boo booo woof ouch ugh ughh meh hooray hurray
  cute cuties uber ubering ubered coworker coworkers facetime facetimes
`)

// Newer everyday nouns that are too recent or too compound for the English list.
export const MODERN_TERMS = list(`
  airbnb airpods anime app apps balatro bbq bereal bitcoin bluesky bocce boardgame brunch btc canva capcut chatbot
  chatgpt claude codex copilot covid crypto cursor deepseek discord dnd doordash dropbox ebay etsy faker fifa fortnite
  fps gcal gemini github gmail google gpt gpu grok hinge hulu icloud instagram instacart iphone ipad kahoot kbbq
  lcbo linkedin llm llms lulu macbook maptap matcha mcdonalds mri netflix nintendo nfl nba nhl openai osmows
  partiful pickleball pickle playlist podcast podcasts poutine presto ps5 pokemon reels reddit rsvp sauga
  selfie seltzer seltzers skipthedishes snapchat spikeball splitwise spotify starbucks steam strava substack
  sudoku tcg tennis tesla tft tiktok tiktoks tinder ttc twitch uber ubereats uni valorant venmo volleyball
  whatsapp wifi wordle youtube zoom playlists internship leetcode groceries haircut vacay staycation winrate
  rematch matchup scotiabank coop spreadsheet workout workouts gymming
`)

// Ordinary describing words that also follow "so" and "kinda".
export const PLAIN_ADJECTIVES = list(`
  bad good great hot cold warm cool nice sad mad glad late early long short big small huge tiny fast slow hard soft
  easy fun real true wrong right close far near old new young tall thin fat full free fresh clean cute sweet smart
  dumb weird odd rare common rough tough tight loose deep dark bright loud quiet calm safe dead alive drunk sober
  tired awake asleep broke rich poor cheap fine ok okay down up in out off over much many few little less more most
  often soon well badly excited keen proud pumped worth sure ready open different similar important upset intense
  extreme insane crazy epic classic perfect solid strong weak brave gross vile rude mean kind fair unfair humid
  hungover hyped gay straight single wet dry bland numb sore lame stupid bored behind ahead lost stuck bliss legit
  neat chill
`)