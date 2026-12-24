/*
 * The questions the chat's own Krillion and Noillirk ask. Each answer can have other spellings
 * after a "/". Words that usually mean something else, like "seal" or "date", are left out.
 */

export type PromptId = keyof typeof LISTS

const LISTS = {
  animal: `dog/doggy/doggo/puppy/pup, cat/kitty/kitten, horse/pony, cow, pig/piglet, sheep/lamb, goat, chicken/hen, rooster, duck/duckling, goose/geese, turkey, monkey, gorilla, chimp/chimpanzee, orangutan, lion, tiger, leopard, cheetah, panther, jaguar, cougar, lynx, bear, polar bear, grizzly, panda, koala, kangaroo, wolf/wolves, fox, coyote, raccoon, skunk, squirrel, chipmunk, beaver, otter, badger, rabbit/bunny, hare, hamster, guinea pig, gerbil, mouse/mice, rat, hedgehog, porcupine, sloth, armadillo, anteater, deer, moose, elk, caribou, reindeer, buffalo, bison, camel, llama, alpaca, giraffe, zebra, elephant, rhino/rhinoceros, hippo/hippopotamus, donkey, mule, whale, dolphin, shark, orca, octopus, squid, jellyfish, lobster, crab, shrimp, krill, starfish, seahorse, stingray, salmon, tuna, goldfish, clam, oyster, snail, slug, worm, snake, python, cobra, lizard, gecko, iguana, chameleon, crocodile/croc, alligator/gator, turtle, tortoise, frog, toad, salamander, newt, spider, tarantula, scorpion, ant, bee, wasp, hornet, butterfly/butterflies, moth, beetle, cockroach/roach, mosquito, cricket, grasshopper, ladybug, dragonfly/dragonflies, centipede, bird, eagle, hawk, falcon, owl, pigeon, seagull, crow, raven, parrot, penguin, flamingo, ostrich, peacock, swan, pelican, vulture, hummingbird, woodpecker, walrus, ferret, weasel, possum/opossum, platypus, dinosaur, unicorn, dragon`,
  food: `pizza, burger/hamburger/cheeseburger, fries/french fries, hot dog/hotdog, taco, burrito, quesadilla, nachos/nacho, sushi, ramen, pho, noodles/noodle, pasta, spaghetti, lasagna, mac and cheese, rice, fried rice, curry, butter chicken, dumpling, pad thai, shawarma, falafel, gyro, kebab, hummus, poutine, steak, ribs, brisket, bacon, sausage, ham, chicken, wings, nuggets, meatball, turkey, salmon, tuna, shrimp, lobster, crab, oyster, sandwich, grilled cheese, bagel, toast, bread, croissant, pancake, waffle, cereal, oatmeal, yogurt, egg, omelette/omelet, cheese, butter, soup, chili, salad, broccoli, carrot, potato, sweet potato, tomato, onion, garlic, mushroom, cucumber, lettuce, spinach, corn, beans, tofu, avocado, guac/guacamole, salsa, ketchup, mustard, mayo, hot sauce, apple, banana, orange, grape, strawberry/strawberries, blueberry/blueberries, raspberry/raspberries, cherry/cherries, peach, pear, plum, mango, pineapple, watermelon, lemon, lime, coconut, kiwi, popcorn, pretzel, cracker, peanut butter, peanut, almond, chocolate, candy, gummy bear, cookie, brownie, cake, cheesecake, cupcake, muffin, donut/doughnut, pie, ice cream, gelato, popsicle, honey, maple syrup, jerky, kbbq/korean bbq, hot pot/hotpot, dim sum, fish and chips, eggplant`,
  drink: `water, coffee, latte, espresso, cappuccino, iced coffee, cold brew, tea, green tea, matcha, chai, bubble tea/boba, milk, chocolate milk, hot chocolate, milkshake, smoothie, juice, orange juice, apple juice, lemonade, iced tea, soda, coke/coca cola, pepsi, sprite, ginger ale, root beer, dr pepper, mountain dew, red bull, gatorade, celsius, protein shake, kombucha, beer/beers, ipa, lager, guinness, cider, wine, red wine, white wine, champagne, prosecco, sangria, vodka, tequila, whiskey/whisky, bourbon, rum, gin, sake, soju, margarita/marg, martini, espresso martini, mojito, negroni, mimosa, aperol/aperol spritz, old fashioned, white claw, seltzer, four loko, jagerbomb/jager bomb, jager/jagermeister, fireball, baileys, slushie/slushy, fanta, heineken, budweiser, coors`,
  place: `canada, america/usa, mexico, england, scotland, ireland, france, spain, portugal, italy, greece, germany, austria, switzerland, belgium, netherlands, denmark, sweden, norway, finland, iceland, poland, ukraine, russia, croatia, hungary, romania, israel, lebanon, egypt, morocco, nigeria, kenya, south africa, iran, iraq, saudi arabia, india, pakistan, china, japan, korea, taiwan, hong kong, thailand, vietnam, cambodia, philippines, indonesia, malaysia, singapore, australia, new zealand, brazil, argentina, chile, peru, colombia, costa rica, panama, cuba, jamaica, bahamas, puerto rico, dominican/dominican republic, hawaii, alaska, california, texas, florida, new york/nyc, boston, chicago, detroit, philadelphia/philly, miami, atlanta, nashville, new orleans, dallas, houston, denver, las vegas/vegas, los angeles, san francisco, san diego, seattle, portland, toronto, montreal, ottawa, vancouver, calgary, edmonton, winnipeg, halifax, quebec, niagara, banff, muskoka, whistler, saskatoon, london, paris, rome, venice, milan, barcelona, madrid, ibiza, lisbon, amsterdam, berlin, munich, prague, vienna, budapest, dublin, athens, istanbul, dubai, tokyo, kyoto, osaka, seoul, beijing, shanghai, bangkok, bali, melbourne, buffalo, cleveland, greenland, antarctica`,
  sport: `hockey, soccer, football, basketball, baseball, volleyball, tennis, table tennis/ping pong, badminton, squash, pickleball, golf, mini golf, bowling, darts, curling, lacrosse, rugby, cricket, dodgeball, ultimate frisbee/frisbee, spikeball, softball, handball, field hockey, water polo, swimming, surfing, rowing, kayaking, canoeing, sailing, skiing, snowboarding, skating, figure skating, skateboarding, snowshoeing, tobogganing, biking/cycling, sprinting, marathon, triathlon, hiking, climbing/rock climbing, bouldering, gymnastics, yoga, pilates, boxing, kickboxing, wrestling, ufc/mma, karate, judo, jiu jitsu/bjj, taekwondo, fencing, archery, weightlifting, powerlifting, crossfit, chess, poker, f1/formula 1, nascar, karting/go karting, paintball, laser tag, fishing`,
  body: `head, hair, forehead, eyebrow, eye, eyelash, ear, nose, cheek, mouth, lip, tongue, tooth/teeth, gums, chin, jaw, beard, moustache/mustache/stache, neck, throat, shoulder, spine, chest, pec, rib, stomach/tummy, belly, abs, waist, hip, butt/bum/ass, glute, arm, armpit, bicep, tricep, forearm, elbow, wrist, hand, finger, thumb, pinky, knuckle, fist, leg, thigh, quad, hamstring, hammy/hammies, knee, shin, calf/calves, ankle, foot/feet, heel, toe, skin, bone, muscle, brain, heart, lung, liver, kidney, bladder, blood, skull, nipple, delt, achilles, acl, tonsil, appendix, vein`,
  clothing: `shirt, tshirt/t shirt/tee, tank top, polo, sweater, hoodie, sweatshirt, crewneck, cardigan, jacket, coat, parka, blazer, suit, tux/tuxedo, bow tie, dress, skirt, jeans, pants, sweatpants, khakis, leggings, shorts, jorts, overalls, underwear, boxers, bra, thong, sock, shoe, sneaker, boot, sandal, flip flop, crocs, loafers, slippers, cleats, skates, hat, toque, beanie, fedora, scarf, mittens, gloves/glove, necklace, earring, bracelet, sunglasses, glasses, goggles, helmet, jersey, uniform, costume, pyjamas/pajamas/pjs, robe, bikini, swimsuit/bathing suit, swim trunks, onesie, lulus/lululemon, jordans, wallet, purse, backpack, fanny pack, apron, wig, durag, bandana, cowboy hat, bucket hat`,
  job: `doctor, nurse, dentist, surgeon, therapist, pharmacist, vet, paramedic, lawyer, judge, cop/police/police officer, detective, firefighter/fireman, soldier, spy, pilot, flight attendant, astronaut, sailor, bus driver, uber driver, trucker/truck driver, mechanic, engineer, plumber, electrician, carpenter, welder, contractor, architect, realtor, landlord, accountant, banker, consultant, analyst, trader, boss, ceo, intern, recruiter, salesman, cashier, barista, bartender, bouncer, waiter/waitress, chef, cook, baker, butcher, farmer, gardener, janitor, cleaner, teacher, prof/professor, principal, tutor, coach, ref/referee, lifeguard, scientist, developer/dev, programmer, designer, artist, painter, photographer, actor/actress, director, producer, comedian, singer, rapper, musician, dj, dancer, writer, author, journalist, editor, influencer, streamer, youtuber, podcaster, politician, president, prime minister, mayor, priest, pope, magician, clown, stripper, barber, hairdresser, nanny, babysitter, librarian, secretary, security guard, delivery guy, mailman, lumberjack, pirate, wizard`,
  home: `couch/sofa, chair, desk, bed, mattress, pillow, blanket, lamp, tv, speaker, laptop, computer/pc, keyboard, printer, phone, charger, fridge, freezer, oven, stove, microwave, toaster, air fryer, blender, kettle, dishwasher, sink, plate, bowl, mug, cup, glass, fork, spoon, knife/knives, toilet, toilet paper, shower, bath/bathtub, towel, soap, shampoo, toothbrush, toothpaste, mirror, washer/washing machine, dryer, laundry, vacuum, broom, mop, garbage, recycling, door, window, curtain, carpet, rug, stairs, basement, garage, attic, balcony, backyard, closet, drawer, shelf/shelves, bookshelf, candle, clock, heater, ac/air conditioning, thermostat, doorbell, hammer, screwdriver, scissors, battery/batteries, lightbulb/light bulb, extension cord, hot tub, bbq, projector, xbox, playstation/ps5`,
} as const

export const PROMPTS: Record<PromptId, { rare: string; common: string; wrong: string }> = {
  animal: { rare: 'Name an animal', common: 'the animal', wrong: 'an animal' },
  food: { rare: 'Name a food', common: 'the food', wrong: 'a food' },
  drink: { rare: 'Name a drink', common: 'the drink', wrong: 'a drink' },
  place: { rare: 'Name a city or country', common: 'the city or country', wrong: 'a place' },
  sport: { rare: 'Name a sport or hobby', common: 'the sport or hobby', wrong: 'a sport' },
  body: { rare: 'Name a body part', common: 'the body part', wrong: 'a body part' },
  clothing: {
    rare: 'Name something you wear',
    common: 'the thing you wear',
    wrong: 'something you wear',
  },
  job: { rare: 'Name a job', common: 'the job', wrong: 'a job' },
  home: {
    rare: 'Name something in a house',
    common: 'the thing in a house',
    wrong: 'something in a house',
  },
}

export const PROMPTS_PER_GAME = 7

export const PROMPT_IDS = Object.keys(PROMPTS) as PromptId[]

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u2018\u2019'.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const singular = (word: string) =>
  word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word

type Answers = { byForm: Map<string, string>; longest: number }
const built = new Map<PromptId, Answers>()

// Every spelling of every answer, and the name it goes by.
const answersTo = (prompt: PromptId) => {
  const before = built.get(prompt)
  if (before) return before
  const byForm = new Map<string, string>()
  let longest = 1
  LISTS[prompt].split(',').forEach((entry) => {
    const forms = entry.trim().split('/')
    forms.forEach((form) => {
      const words = plain(form)
      longest = Math.max(longest, words.split(' ').length)
      for (const each of [words, singular(words), `${words}s`, `${words}es`]) {
        if (!byForm.has(each)) byForm.set(each, forms[0])
      }
    })
  })
  const answers = { byForm, longest }
  built.set(prompt, answers)
  return answers
}

export const matchAnswer = (prompt: PromptId, typed: string) => {
  const words = plain(typed).replace(/^(a|an|the|some) /, '')
  const { byForm } = answersTo(prompt)
  return byForm.get(words) ?? byForm.get(singular(words)) ?? null
}

// The answers a message mentions, each once. "Ice cream" doesn't also count as "cream".
export const answersIn = (text: string): Array<{ prompt: PromptId; answer: string }> => {
  const words = plain(text).split(' ')
  return PROMPT_IDS.flatMap((prompt) => {
    const { byForm, longest } = answersTo(prompt)
    const found = new Set<string>()
    for (let at = 0; at < words.length; at += 1) {
      for (let length = Math.min(longest, words.length - at); length > 0; length -= 1) {
        const answer = byForm.get(length === 1 ? words[at] : words.slice(at, at + length).join(' '))
        if (!answer) continue
        found.add(answer)
        at += length - 1
        break
      }
    }
    return [...found].map((answer) => ({ prompt, answer }))
  })
}
