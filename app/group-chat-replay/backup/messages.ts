import { extensionOf, makeAttachment } from '../parse/attachments'
import { isEmojiOnly } from '../parse/emoji'
import { countCalls, makeLink, uniqueReactions } from '../parse/chat'
import { ChatLink, ChatMessage, NormalizedChat } from '../parse/types'
import { Bytes, toText } from './bytes'
import { Contacts, nameEveryone } from './contacts'
import { field, openArchive, readPlist } from './plist'
import { Database, Value } from './sqlite'

/*
 * Turns the Messages database into a chat the recap can count. A Mac and an iPhone keep it
 * in the same tables.
 */

const GROUP = 43
const NOTICE = { none: 0, photo: 3, call: 6 }
// Counted from the first moment of 2001.
const EPOCH_MS = 978_307_200_000
const REACTIONS = ['Loved', 'Liked', 'Disliked', 'Laughed', 'Emphasized', 'Questioned']
const EMOJI_REACTION = 6
const TITLE_NAMES = 4

export type ChatChoice = {
  id: number
  title: string
  people: number
  messages: number
  lastMs: number
}

// Where a photo or video is kept, next to the name the rest of the app knows it by.
export type StoredMedia = { path: string; storedAt: string }

const toMs = (value: Value) => {
  const date = Number(value ?? 0)
  // Older ones count seconds, and newer ones billionths of a second.
  return date ? EPOCH_MS + Math.round(Math.abs(date) > 1e12 ? date / 1e6 : date * 1000) : 0
}

const text = (value: Value) => (typeof value === 'string' ? value : '')

const NAME = [...'NSString'].map((letter) => letter.charCodeAt(0))

// Newer messages keep their words inside a saved object. The words follow the object's kind, some
// marks that never change, and their length.
const wordsIn = (body: Value) => {
  if (!(body instanceof Uint8Array)) return ''
  let at = -1
  for (let start = body.indexOf(NAME[0]); start >= 0; start = body.indexOf(NAME[0], start + 1)) {
    if (NAME.every((letter, index) => body[start + index] === letter)) {
      at = start + NAME.length
      break
    }
  }
  if (at < 0) return ''
  const plus = body.indexOf(0x2b, at)
  if (plus < 0 || plus - at > 12) return ''
  at = plus + 1
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength)
  let length = body[at]
  at += 1
  if (length === 0x81) {
    length = view.getUint16(at, true)
    at += 2
  } else if (length === 0x82) {
    length = view.getUint32(at, true)
    at += 4
  }
  return toText(body.subarray(at, at + length))
}

// Every version of an edited message is kept beside it, by the part of the message it belongs to.
const firstVersion = (summary: Value) => {
  if (!(summary instanceof Uint8Array)) return undefined
  try {
    const parts = field(readPlist(summary as Bytes), 'ec')
    const versions = parts === undefined ? undefined : field(parts, '0')
    if (!Array.isArray(versions) || versions.length < 2) return undefined
    const first = field(versions[0], 't')
    return (first instanceof Uint8Array && tidy(wordsIn(first))) || undefined
  } catch {
    return undefined
  }
}

// Photos leave a mark where they sat among the words.
const tidy = (words: string) =>
  words
    .replace(/[\uFFFC\uFFFD]/g, '\n')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const URL_RE = /https?:\/\/[^\s<>"]+/gi
const urlsIn = (words: string) =>
  (words.match(URL_RE) ?? []).map((url) => url.replace(/[.,!?:;'”’)\]]+$/, ''))

const linkFrom = (preview: Value, words: string): ChatLink | null => {
  const [typed = ''] = urlsIn(words)
  if (!(preview instanceof Uint8Array)) return makeLink(typed)
  try {
    const open = openArchive(preview as Bytes)
    const read = (...trail: Array<string | number>) => {
      const value = open('richLinkMetadata', ...trail)
      return typeof value === 'string' ? value : ''
    }
    const address = (...trail: Array<string | number>) => read(...trail, 'NS.relative')
    return makeLink(
      address('originalURL') || address('URL') || typed,
      read('title') || read('siteName'),
      read('summary'),
      address('imageMetadata', 'URL') || address('images', 0, 'URL')
    )
  } catch {
    return makeLink(typed)
  }
}

const APP_RE = /^com\.apple\.messages\.MSMessageExtensionBalloonPlugin/
const describeApp = (app: string) => {
  if (/DigitalTouch/i.test(app)) return 'a Digital Touch'
  if (/poll/i.test(app)) return 'a poll'
  return ''
}

const listNames = (names: string[]) => {
  const shown = names.length > TITLE_NAMES + 1 ? names.slice(0, TITLE_NAMES) : names
  const rest = names.length - shown.length
  const all = rest ? [...shown, `${rest} more`] : shown
  return all.length > 1
    ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`
    : (all[0] ?? '')
}

type Group = ChatChoice & { messageIds: Set<number>; addresses: string[] }

export const openMessages = (db: Database, contacts: Contacts) => {
  const addresses = new Map<number, string>()
  db.each('handle', ['id'], ([address], rowId) => addresses.set(rowId, text(address)))
  const members = new Map<number, string[]>()
  db.each('chat_handle_join', ['chat_id', 'handle_id'], ([chat, handle]) => {
    const address = addresses.get(Number(handle))
    if (address) members.set(Number(chat), [...(members.get(Number(chat)) ?? []), address])
  })
  // Reactions and notices are kept as messages too, but nobody would count them.
  const words = new Set<number>()
  db.each('message', ['associated_message_type', 'item_type'], ([kind, notice], rowId) => {
    if (Number(kind ?? 0) < 1000 && !Number(notice ?? 0)) words.add(rowId)
  })
  const count = (ids: Iterable<number>) => [...ids].filter((id) => words.has(id)).length
  const sent = new Map<number, { ids: number[]; last: number }>()
  db.each(
    'chat_message_join',
    ['chat_id', 'message_id', 'message_date'],
    ([chat, message, date]) => {
      const found = sent.get(Number(chat)) ?? { ids: [], last: 0 }
      found.ids.push(Number(message))
      found.last = Math.max(found.last, toMs(date))
      sent.set(Number(chat), found)
    }
  )

  // A chat that moved between iMessage and text messages is saved as two. It is still one chat.
  const groups = new Map<string, Group>()
  db.each('chat', ['style', 'display_name'], ([style, name], rowId) => {
    const messages = sent.get(rowId)
    if (style !== GROUP || !messages) return
    const inside = [...new Set(members.get(rowId) ?? [])]
    const key = `${text(name)}\n${inside.length ? [...inside].sort().join('\n') : rowId}`
    const same = groups.get(key)
    if (same) {
      messages.ids.forEach((id) => same.messageIds.add(id))
      same.messages = count(same.messageIds)
      same.lastMs = Math.max(same.lastMs, messages.last)
      return
    }
    const names = [...new Set(nameEveryone(inside, contacts).values())]
    groups.set(key, {
      id: rowId,
      title: text(name).trim() || listNames(names) || 'Group chat',
      people: names.length + 1,
      messages: count(messages.ids),
      lastMs: messages.last,
      messageIds: new Set(messages.ids),
      addresses: inside,
    })
  })
  const list = [...groups.values()]
    .filter((group) => group.messages)
    .sort((a, b) => b.messages - a.messages)

  const read = (id: number): { chat: NormalizedChat; media: StoredMedia[] } => {
    const group = list.find((item) => item.id === id)
    if (!group) throw new Error('That chat isn’t in here any more.')

    const attachmentsOf = new Map<number, number[]>()
    const wantedFiles = new Set<number>()
    db.each('message_attachment_join', ['message_id', 'attachment_id'], ([message, file]) => {
      if (!group.messageIds.has(Number(message))) return
      attachmentsOf.set(Number(message), [
        ...(attachmentsOf.get(Number(message)) ?? []),
        Number(file),
      ])
      wantedFiles.add(Number(file))
    })
    const files = new Map<number, { path: string; sticker: boolean }>()
    const media: StoredMedia[] = []
    db.each(
      'attachment',
      ['filename', 'transfer_name', 'is_sticker', 'hide_attachment'],
      ([filename, sentAs, sticker, hidden], rowId) => {
        const storedAt = text(filename)
        const extension = extensionOf(storedAt) || extensionOf(text(sentAs))
        // Pictures that belong to a link's preview.
        if (!storedAt || hidden || extension === 'pluginpayloadattachment') return
        const path = `attachments/${rowId}${extension ? `.${extension}` : ''}`
        files.set(rowId, { path, sticker: Boolean(sticker) })
        media.push({ path, storedAt })
      },
      (rowId) => wantedFiles.has(rowId)
    )

    type Row = { senderId: number; mine: boolean; message: ChatMessage }
    const rows = new Map<string, Row>()
    const reacted: Array<{
      to: string
      by: Omit<Row, 'message'>
      type: number
      emoji: string
      at: number
    }> = []
    const calls: number[] = []
    let groupPhoto = { at: 0, path: '' }
    db.each(
      'message',
      [
        'guid',
        'text',
        'attributedBody',
        'date',
        'is_from_me',
        'handle_id',
        'item_type',
        'balloon_bundle_id',
        'payload_data',
        'associated_message_guid',
        'associated_message_type',
        'associated_message_emoji',
        'thread_originator_guid',
        // Not there before iOS 16, when editing arrived.
        'date_edited',
        'message_summary_info',
      ],
      (values, rowId) => {
        const [
          guid,
          plain,
          body,
          date,
          fromMe,
          handle,
          notice,
          balloon,
          preview,
          onto,
          kind,
          emoji,
          thread,
          editedAt,
          summary,
        ] = values
        const at = toMs(date)
        const type = Number(kind ?? 0)
        const by = { senderId: Number(handle ?? 0), mine: fromMe === 1 }
        if (type >= 1000 && type < 5000) {
          // Which part of the message it is on comes first.
          const to = text(onto).replace(/^(?:p:\d+\/|bp:)/, '')
          if (type >= 2000 && type < 4000) reacted.push({ to, by, type, emoji: text(emoji), at })
          return
        }
        const attached = (attachmentsOf.get(rowId) ?? []).flatMap((file) => files.get(file) ?? [])
        const item = Number(notice ?? 0)
        if (item === NOTICE.call) calls.push(at)
        if (item === NOTICE.photo && attached.length && at >= groupPhoto.at) {
          groupPhoto = { at, path: attached[0].path }
        }
        if (item !== NOTICE.none) return

        const app = text(balloon)
        const isLink = /URLBalloonProvider/.test(app)
        const raw = tidy(text(plain) || wordsIn(body))
        const links = isLink ? [linkFrom(preview, raw)] : urlsIn(raw).map((url) => makeLink(url))
        const words = isLink ? tidy(raw.replace(URL_RE, '')) : app ? describeApp(app) : raw
        const kept = links.filter((link): link is ChatLink => Boolean(link))
        const hasLink = kept.length > 0 || APP_RE.test(app)
        if (!words && !attached.length && !hasLink) return
        const id = text(guid) || `message-${rowId}`
        rows.set(id, {
          ...by,
          message: {
            id,
            sender: '',
            sentByMe: by.mine,
            timestampMs: at,
            text: words,
            // Unsending counts as an edit too, but it leaves no words behind.
            ...(Number(editedAt ?? 0) > 0 &&
              words && { edited: true, before: firstVersion(summary) }),
            attachments: isLink
              ? []
              : attached.map(({ path, sticker }) =>
                  makeAttachment(path, sticker ? 'sticker' : undefined)
                ),
            reactions: [],
            replyToId: text(thread) || undefined,
            hasLink,
            links: kept.filter(
              (link, index) => kept.findIndex((other) => other.url === link.url) === index
            ),
          },
        })
      },
      (rowId) => group.messageIds.has(rowId)
    )

    // People who have left are only known from what they sent.
    const everyone = new Set(group.addresses)
    ;[...rows.values(), ...reacted.map((item) => item.by)].forEach(({ senderId, mine }) => {
      const address = addresses.get(senderId)
      if (!mine && address) everyone.add(address)
    })
    const names = nameEveryone([...everyone], contacts)
    const nameOf = ({ senderId, mine }: Omit<Row, 'message'>) =>
      mine ? 'Me' : (names.get(addresses.get(senderId) ?? '') ?? 'Unknown')

    // Everyone's last word on each message. Taking a reaction back leaves nothing.
    const last = new Map<string, Map<string, string | null>>()
    reacted
      .sort((a, b) => a.at - b.at)
      .forEach(({ to, by, type, emoji }) => {
        const removed = type >= 3000
        const which = type % 1000
        const value = which === EMOJI_REACTION ? emoji : REACTIONS[which]
        if (!value && !removed) return
        const on = last.get(to) ?? new Map<string, string | null>()
        last.set(to, on.set(nameOf(by), removed ? null : value))
      })

    const messages = [...rows.values()]
      .map(
        (row): ChatMessage => ({
          ...row.message,
          sender: nameOf(row),
          reactions: uniqueReactions(
            [...(last.get(row.message.id) ?? [])].flatMap(([from, value]) =>
              value ? [{ from, value, kind: isEmojiOnly(value) ? 'emoji' : 'tapback' }] : []
            )
          ),
        })
      )
      .sort((a, b) => a.timestampMs - b.timestampMs)
    if (!messages.length) throw new Error('There are no messages in that chat.')

    return {
      chat: {
        titleHint: group.title,
        participants: [...new Set(messages.map((message) => message.sender))].sort((a, b) =>
          a.localeCompare(b)
        ),
        messages,
        startMs: messages[0].timestampMs,
        endMs: messages[messages.length - 1].timestampMs,
        groupPhotoPath: groupPhoto.path || undefined,
        faceTimeCount: countCalls(calls),
      },
      media,
    }
  }

  const chats = list.map(
    ({ id, title, people, messages, lastMs }): ChatChoice => ({
      id,
      title,
      people,
      messages,
      lastMs,
    })
  )
  return { chats, read }
}

// Photos still in iCloud, or gone, leave only a note that something was there.
export const withoutMissing = (chat: NormalizedChat, missing: Set<string>): NormalizedChat => ({
  ...chat,
  groupPhotoPath:
    chat.groupPhotoPath && missing.has(chat.groupPhotoPath) ? undefined : chat.groupPhotoPath,
  messages: chat.messages.map((message) => {
    const attachments = message.attachments.filter((item) => !missing.has(item.path))
    if (attachments.length === message.attachments.length) return message
    return {
      ...message,
      attachments,
      text: message.text || (attachments.length ? '' : 'an attachment'),
    }
  }),
})
