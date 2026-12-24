import { Database } from './sqlite'

export type Contact = { id: string; first: string; full: string }
export type Contacts = Map<string, Contact>

const PHONE = 3
const EMAIL = 4

// The same number can be saved with or without its country, so only the end of it counts.
export const contactKey = (value: string) =>
  value.includes('@') ? value.trim().toLowerCase() : value.replace(/\D/g, '').slice(-10)

export const readContacts = (book: Database): Contacts => {
  const people = new Map<number, Contact>()
  book.each('ABPerson', ['First', 'Last', 'Nickname', 'Organization'], (values, rowId) => {
    const [first, last, nickname, company] = values.map((value) => String(value ?? '').trim())
    const full = [first, last].filter(Boolean).join(' ') || nickname || company
    if (full) people.set(rowId, { id: `contact-${rowId}`, first: first || full, full })
  })
  const contacts: Contacts = new Map()
  book.each('ABMultiValue', ['record_id', 'property', 'value'], ([owner, kind, value]) => {
    const person = people.get(Number(owner))
    if (!person || typeof value !== 'string' || (kind !== PHONE && kind !== EMAIL)) return
    const key = contactKey(value)
    if (key && !contacts.has(key)) contacts.set(key, person)
  })
  return contacts
}

const prettyNumber = (value: string) => {
  const digits = value.replace(/^\+1(?=\d{10}$)/, '')
  return /^\d{10}$/.test(digits)
    ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
    : value
}

// Everyone's first name, or more of it when two people in the chat share one. Someone with a phone
// number and an email address is still one person.
export const nameEveryone = (addresses: string[], contacts: Contacts) => {
  const known = new Map(addresses.map((address) => [address, contacts.get(contactKey(address))]))
  const people = new Map<string, Contact>()
  known.forEach((contact) => contact && people.set(contact.id, contact))
  const shared = (name: (contact: Contact) => string, contact: Contact) =>
    [...people.values()].some((other) => other.id !== contact.id && name(other) === name(contact))
  return new Map(
    addresses.map((address) => {
      const contact = known.get(address)
      if (!contact) return [address, prettyNumber(address)]
      if (!shared((item) => item.first, contact)) return [address, contact.first]
      if (!shared((item) => item.full, contact)) return [address, contact.full]
      return [address, `${contact.full} ${address.slice(-4)}`]
    })
  )
}
