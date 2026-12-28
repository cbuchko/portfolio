/** It goes on a good deal longer than anybody thought it would. */
const FIRSTS = [
  ['', ''],
  ['un', 'U'],
  ['duo', 'D'],
  ['tre', 'T'],
  ['quattuor', 'Qa'],
  ['quin', 'Qi'],
  ['sex', 'Sx'],
  ['septen', 'Sp'],
  ['octo', 'Oc'],
  ['novem', 'No'],
]
const TENS = [
  ['vigintillion', 'Vg'],
  ['trigintillion', 'Tg'],
  ['quadragintillion', 'Qg'],
  ['quinquagintillion', 'Qq'],
  ['sexagintillion', 'Sg'],
  ['septuagintillion', 'St'],
  ['octogintillion', 'Og'],
  ['nonagintillion', 'Ng'],
]
  .flatMap(([name, letters]) => FIRSTS.map(([a, b]) => [a + name, b + letters]))
  .slice(1)
const NAMES = [
  '',
  'thousand',
  'million',
  'billion',
  'trillion',
  'quadrillion',
  'quintillion',
  'sextillion',
  'septillion',
  'octillion',
  'nonillion',
  'decillion',
  'undecillion',
  'duodecillion',
  'tredecillion',
  'quattuordecillion',
  'quindecillion',
  'sexdecillion',
  'septendecillion',
  'octodecillion',
  'novemdecillion',
  'vigintillion',
  ...TENS.map(([one]) => one),
]
const SHORT = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
  'Ud',
  'Dd',
  'Td',
  'Qd',
  'Qn',
  'Sd',
  'Sn',
  'Od',
  'Nd',
  'Vg',
  ...TENS.map(([, one]) => one),
]

const split = (value: number): [number, number] => {
  let step = Math.min(Math.floor(Math.log10(value) / 3), NAMES.length - 1)
  let rest = value / 1000 ** step
  // 999.96 thousand would print as 1000 thousand.
  if (rest >= 999.5 && step < NAMES.length - 1) {
    step += 1
    rest /= 1000
  }
  return [rest, step]
}

const digits = (value: number) => {
  if (value >= 100) return Math.floor(value).toString()
  const places = value >= 10 ? 10 : 100
  return (Math.floor(value * places + 1e-6) / places).toString()
}

/** 1.25M. For costs and anything small. */
export const short = (value: number) => {
  if (value < 1000) return value < 10 && value % 1 ? value.toFixed(1) : Math.floor(value).toString()
  const [rest, step] = split(value)
  return digits(rest) + SHORT[step]
}

/** 1,234,567 while it fits, then 1.234 billion. For the counter. */
export const long = (value: number) => {
  if (value < 1e9) return Math.floor(value).toLocaleString('en-US')
  const [rest, step] = split(value)
  return `${(Math.floor(rest * 1000) / 1000).toFixed(3)} ${NAMES[step]}`
}

/** Every last digit of it. */
export const full = (value: number) =>
  value < 1e21
    ? Math.floor(value).toLocaleString('en-US')
    : BigInt(Math.floor(value)).toLocaleString('en-US')

export const money = (value: number) => `$${short(value)}`

export const playtime = (seconds: number) => {
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const part = (count: number, name: string) => `${count} ${name}${count === 1 ? '' : 's'}`
  return hours
    ? `${part(hours, 'hour')} and ${part(minutes % 60, 'minute')}`
    : part(minutes, 'minute')
}

/** So many seconds, as hours, minutes and seconds. */
export const clock = (seconds: number) => {
  const two = (value: number) => String(Math.floor(value)).padStart(2, '0')
  return `${Math.floor(seconds / 3600)}:${two((seconds / 60) % 60)}:${two(seconds % 60)}`
}
