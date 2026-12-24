// Posts are dated by day, with no time zone, so they are read back in the same one.
const day = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const full = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

export const formatDay = (date: string) => day.format(new Date(date))

export default function formatDate(date: string) {
  return full.format(new Date(date))
}
