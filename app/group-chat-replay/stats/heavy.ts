import { ChatMessage } from '../parse/types'
import { countedReactions } from './helpers'
import { isLaughReaction, LAUGH_TEXT_RE } from './reactions'

/*
 * Finds the few moments nobody should meet on a big screen with their friends: a death, a family
 * tragedy, somebody in serious danger. They are left out of the highlights and still count in every total.
 *
 * This is kept light on purpose. Breakups, lost jobs, fights and bad days are part of the story and
 * stay in. People joke about dying all the time, so what matters is how the chat answered: comfort
 * means it was real, laughing means it wasn't.
 */

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const ANSWER_MS = 3 * HOUR
const ANSWERS = 40
const AFTERMATH_MS = 14 * DAY

const FAMILY = String.raw`(?:(?:step|god|great[- ]?)?(?:grand ?)?(?:mom|mum|mother|ma|dad|father|pa|parents?|son|daughter|kid)|grammy|granny|gramps|nana|nan|papa|opa|oma|nonna|nonno|abuela|abuelo|brother|sister|uncle|aunt|auntie|cousin|wife|husband|girlfriend|boyfriend|friend|baby|niece|nephew|dog|cat|puppy)`
const WHOSE = String.raw`(?:my|his|her|our|their|your)`
// "my dad", "my best friend jake", "my dad's friend"
const SOMEONE = String.raw`\b${WHOSE} (?:\w+ )?${FAMILY}(?:'s ${FAMILY})?(?: \w+)?`

// "He's gone." and not "he's gone till friday".
const ENDS = String.raw`(?= ?(?:$|[.,!…]|now\b|last (?:night|week)|this (?:morning|week)|today|yesterday))`

const any = (...parts: string[]) => new RegExp(parts.join('|'), 'i')

// Said this plainly it stands without an answer, as long as nobody laughs.
const PLAIN = any(
  String.raw`\bpassed away\b`,
  String.raw`\bpassed (?:peacefully|on (?:last night|this morning|today|yesterday))\b`,
  String.raw`${SOMEONE} (?:just |has |had |have |suddenly |actually )*(?:died|passed(?= (?:last|this|today|yesterday|on)\b)|didn'?t make it)\b(?! laughing| of laughter| at | on (?:me|us)\b)`,
  String.raw`\b(?:lost|losing) ${WHOSE} (?:\w+ )?${FAMILY} (?:to|last|this|yesterday|today|in)\b(?! (?:the|a) (?:crowd|store|mall|club|bar|game))`,
  String.raw`\b(?:took|taken) (?:his|her|their) own life\b`,
  String.raw`\b(?:committed|died by|attempted) suicide\b|\bsuicide attempt\b`,
  String.raw`\btried to (?:kill|hurt) (?:himself|herself|themselves)\b`,
  String.raw`\b(?:in|to|into) hospice\b|\bstillborn\b|\bhad a miscarriage\b|\bmiscarried\b`,
  String.raw`\brest in peace ${FAMILY}\b`
)

// Often a joke or a figure of speech, so somebody has to answer kindly.
const LIKELY = any(
  String.raw`${SOMEONE} (?:is |has |just )*(?:(?:gone|passed|dead|dying)${ENDS}|dying of cancer\b|died\b(?! laughing| of laughter| at | on (?:me|us)\b))`,
  String.raw`\bfuneral\b|\bobituary\b|\bcelebration of life\b|\bmemorial service\b|\blife support\b`,
  String.raw`\b(?:had|have|having) to put (?:him|her|(?:\w+ )?(?:dog|cat|puppy)) down\b`,
  String.raw`\bsuicid(?:e|al)\b|\bself[- ]harm|\b(?:kill(?:ing)?|killed) (?:himself|herself|themselves)\b`,
  String.raw`\b(?:tried|trying|going|want|wanted) to (?:kill myself|end my life|end it all)\b`,
  String.raw`\bdon'?t want to (?:be alive|live anymore|be here anymore)\b`,
  String.raw`\bmanic (?:episode|state)\b|\bpsychotic (?:break|episode)\b|\b(?:in|into|has|having|with) psychosis\b|\bpsych(?:iatric)? (?:ward|hospital|hold)\b`,
  String.raw`\boverdosed?\b|\bmolested\b|\bsexually (?:assaulted|abused)\b`,
  String.raw`\b(?:terminal|has|have|diagnosed with|stage (?:4|four)) (?:\w+ )?cancer\b|\bstage (?:4|four)\b|\bin a coma\b`,
  String.raw`${SOMEONE} (?:had|is having|having) a (?:stroke|heart attack)\b`
)

// Said in every video game, so it takes two people.
const VAGUE = any(
  String.raw`\b(?:he|she) (?:just |has )*(?:died|passed)${ENDS}|\b(?:he|she)(?:'s| is) (?:gone|dead)${ENDS}`
)

// Only ever said about a death, even if the news itself was a phone call or a picture.
const MOURNING = any(
  String.raw`\b(?:sorry (?:for|about)|for) (?:your|ur|the|his|her|their) (?:\w+ )?loss\b`,
  String.raw`\bcondolences?\b`,
  String.raw`\brest (?:in peace|easy)\b`
)

const COMFORT = any(
  MOURNING.source,
  String.raw`\b(?:so|very|really|truly|i'?m|im) sorry\b|\bsorry (?:to hear|for you|about (?:your|that|this)|man|dude|bro)\b`,
  String.raw`\bthinking (?:of|about) (?:you|u|your|him|her|them)\b|\b(?:my|our) (?:thoughts|heart)\b|\bheartbroken\b`,
  String.raw`\bpray(?:ing|ers)\b|\bhere for (?:you|u|ya)\b|\blove (?:you|u|ya)\b|\bsending (?:love|hugs|you)\b`,
  String.raw`\bif (?:you|u) need (?:anything|to talk|us|me|someone)\b|\blet (?:me|us) know if\b`,
  String.raw`\b(?:are|r) (?:you|u) (?:ok|okay|alright|safe)\b|\bplease (?:call|talk to) (?:me|us|someone)\b|\bcalling you\b`,
  String.raw`\bthat'?s (?:so |really )?(?:awful|terrible|horrible|sad|devastating)\b|\bstay strong\b`,
  String.raw`🙏|🕊|💔|🫂|😢`
)

const plain = (message: ChatMessage) => message.text.replace(/[‘’]/g, "'").replace(/\s+/g, ' ')

const isFunny = (message: ChatMessage) =>
  LAUGH_TEXT_RE.test(message.text) || /😂|🤣|💀|😹/u.test(message.text)
const gotLaughs = (message: ChatMessage) =>
  countedReactions(message).some((reaction) => isLaughReaction(reaction.value))

export type HeavyMoments = {
  messages: Set<string>
  // Days that were about it. They would otherwise be some of the busiest.
  days: Set<string>
}

export const findHeavyMoments = (
  messages: ChatMessage[],
  dayOf: (message: ChatMessage) => string
): HeavyMoments => {
  const heavy = new Set<string>()
  const days = new Set<string>()

  const replies = new Map<string, ChatMessage[]>()
  messages.forEach((message) => {
    if (message.replyToId)
      replies.set(message.replyToId, [...(replies.get(message.replyToId) ?? []), message])
  })

  // How everybody else took it.
  const reception = (index: number) => {
    const message = messages[index]
    const kind = new Set<string>()
    const laughing = new Set<string>()
    const hear = (answer: ChatMessage, close: boolean) => {
      if (answer.sender === message.sender) return
      if (isFunny(answer)) {
        // Laughing at a memory later on doesn't make it a joke.
        if (close && !kind.size) laughing.add(answer.sender)
      } else if (COMFORT.test(plain(answer))) kind.add(answer.sender)
    }
    for (let at = index + 1; at < messages.length && at <= index + ANSWERS; at += 1) {
      const answer = messages[at]
      if (answer.timestampMs - message.timestampMs > ANSWER_MS) break
      hear(answer, at <= index + 6)
    }
    replies.get(message.id)?.forEach((answer) => hear(answer, true))
    const joke =
      isFunny(message) || gotLaughs(message) || (laughing.size > 0 && laughing.size >= kind.size)
    return { kind: kind.size, joke }
  }

  // Whatever the same person sent along with it, such as a picture.
  const withNeighbours = (index: number) => {
    const { sender, timestampMs } = messages[index]
    ;[-1, 1].forEach((step) => {
      for (let at = index; messages[at]?.sender === sender; at += step) {
        if (Math.abs(messages[at].timestampMs - timestampMs) > 5 * MINUTE) break
        heavy.add(messages[at].id)
      }
    })
  }

  let until = 0
  // Leaves out the talk that followed, up to where the chat had moved on. Returns where that was.
  const leaveOut = (index: number) => {
    withNeighbours(index)
    let lastHeavy = messages[index].timestampMs
    let at = index
    const laughs: Array<{ at: number; from: string }> = []
    for (; at < messages.length; at += 1) {
      const message = messages[at]
      if (message.timestampMs - lastHeavy > 2 * HOUR) break
      if (message.timestampMs - messages[Math.max(index, at - 1)].timestampMs > 2 * HOUR) break
      const text = plain(message)
      if (isFunny(message)) {
        laughs.push({ at, from: message.sender })
        if (
          new Set(laughs.filter((laugh) => laugh.at > at - 8).map((laugh) => laugh.from)).size > 1
        )
          break
      } else if (PLAIN.test(text) || LIKELY.test(text) || COMFORT.test(text))
        lastHeavy = message.timestampMs
      heavy.add(message.id)
      if (message.timestampMs) days.add(dayOf(message))
    }
    until = lastHeavy + AFTERMATH_MS
    return at
  }

  for (let index = 0; index < messages.length; index += 1) {
    const message = messages[index]
    if (!message.text || !message.timestampMs) continue
    const text = plain(message)
    const isPlain = PLAIN.test(text)
    const isMourning = MOURNING.test(text)
    const isVague = VAGUE.test(text)
    if (!isPlain && !isMourning && !isVague && !LIKELY.test(text)) continue
    const { kind, joke } = reception(index)
    if (joke || (isVague && !isPlain && !LIKELY.test(text) && kind < 2)) continue

    if (isMourning && !isPlain) {
      // Two people mourning is a death, whatever it was that told them.
      let mourners = 1
      let start = index
      for (let at = index + 1; at < messages.length && at <= index + 15; at += 1) {
        if (messages[at].timestampMs - message.timestampMs > ANSWER_MS) break
        if (messages[at].sender !== message.sender && MOURNING.test(plain(messages[at])))
          mourners += 1
      }
      if (mourners > 1) {
        for (let at = index - 1; at >= 0 && at >= index - 8; at -= 1) {
          if (messages[at].timestampMs < message.timestampMs - 30 * MINUTE || isFunny(messages[at]))
            break
          start = at
        }
        index = leaveOut(start) - 1
      } else if (message.timestampMs < until) withNeighbours(index)
      continue
    }

    if (kind) index = Math.max(index, leaveOut(index) - 1)
    // The funeral a week later belongs to it as well.
    else if (isPlain || message.timestampMs < until) withNeighbours(index)
  }
  return { messages: heavy, days }
}
