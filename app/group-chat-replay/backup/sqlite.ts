import { Bytes, Readable, readBytes, toText } from './bytes'

/*
 * Reads tables out of an SQLite file, which is what both a Mac and an iPhone keep messages in.
 * Reading is all it does, so it is a small part of what a whole database library would be.
 */

export type Value = string | number | Bytes | null

// Bigger than any page, and a whole number of them.
const PIECE = 32 * 1024 * 1024
const LEAF = 13
const BRANCH = 5
const WAL_HEAD = 32
const FRAME_HEAD = 24

export const isDatabase = (head: Uint8Array) => toText(head.subarray(0, 15)) === 'SQLite format 3'

const varint = (data: Uint8Array, at: number): [value: number, next: number] => {
  let value = 0
  for (let index = 0; index < 8; index += 1) {
    const byte = data[at + index]
    value = value * 128 + (byte & 127)
    if (byte < 128) return [value, at + index + 1]
  }
  return [value * 256 + data[at + 8], at + 9]
}

const widthOf = (type: number) => {
  if (type < 5) return type
  if (type === 5) return 6
  if (type < 8) return 8
  return type < 12 ? 0 : Math.floor((type - 12) / 2)
}

const decode = (type: number, part: Bytes): Value => {
  if (type === 0) return null
  if (type === 8) return 0
  if (type === 9) return 1
  if (type >= 12) return type % 2 ? toText(part) : part
  if (type === 7) return new DataView(part.buffer, part.byteOffset, 8).getFloat64(0)
  let value = part[0] > 127 ? part[0] - 256 : part[0]
  for (let index = 1; index < part.length; index += 1) value = value * 256 + part[index]
  return value
}

// The names of a table's columns, in order, from the command that made it.
const columnsOf = (sql: string) => {
  const inside = sql.slice(sql.indexOf('(') + 1, sql.lastIndexOf(')'))
  const parts: string[] = ['']
  let depth = 0
  for (const letter of inside) {
    if (letter === '(') depth += 1
    if (letter === ')') depth -= 1
    if (letter === ',' && !depth) parts.push('')
    else parts[parts.length - 1] += letter
  }
  return parts
    .map((part) => part.trim())
    .filter(
      (part) => !/^(?:primary\s+key|unique\s*\(|foreign\s+key|check\s*\(|constraint\s)/i.test(part)
    )
    .map((part) => ({
      name: part.replace(/^["'`[]?([^\s"'`\]]+)[\s\S]*$/, '$1').toLowerCase(),
      isRowId: /\binteger\s+primary\s+key\b/i.test(part),
    }))
}

// Changes that haven't been folded into the database yet wait in a second file.
const latestPages = async (wal: Readable | null | undefined, size: number) => {
  const latest = new Map<number, Bytes>()
  if (!wal || wal.size <= WAL_HEAD) return latest
  const data = await readBytes(wal)
  const view = new DataView(data.buffer)
  let waiting = new Map<number, Bytes>()
  for (let at = WAL_HEAD; at + FRAME_HEAD + size <= data.length; at += FRAME_HEAD + size) {
    // Left over from before the file was last reused.
    if (
      view.getUint32(at + 8) !== view.getUint32(16) ||
      view.getUint32(at + 12) !== view.getUint32(20)
    ) {
      break
    }
    waiting.set(view.getUint32(at), data.subarray(at + FRAME_HEAD, at + FRAME_HEAD + size))
    if (view.getUint32(at + 4)) {
      waiting.forEach((page, number) => latest.set(number, page))
      waiting = new Map()
    }
  }
  return latest
}

export type Database = {
  has: (table: string) => boolean
  // Hands over the columns asked for, one row at a time. Ones this version doesn't have are null.
  each: (
    table: string,
    columns: string[],
    use: (values: Value[], rowId: number) => void,
    wanted?: (rowId: number) => boolean
  ) => void
}

export const openDatabase = async (
  file: Readable,
  wal?: Readable | null,
  onPart?: (part: number) => void
): Promise<Database> => {
  const head = await readBytes(file, 0, 100)
  if (!isDatabase(head)) throw new Error('That file isn’t a database.')
  const written = (head[16] << 8) | head[17]
  const size = written === 1 ? 65536 : written
  const usable = size - head[20]
  const latest = await latestPages(wal, size)
  const pieces: Bytes[] = []
  for (let at = 0; at < file.size; at += PIECE) {
    pieces.push(await readBytes(file, at, Math.min(file.size, at + PIECE)))
    onPart?.(Math.min(1, (at + PIECE) / file.size))
  }

  const page = (number: number) => {
    const at = (number - 1) * size
    const piece = pieces[Math.floor(at / PIECE)]
    const found = latest.get(number) ?? piece?.subarray(at % PIECE, (at % PIECE) + size)
    if (!found?.length) throw new Error('Part of this database is missing.')
    return found
  }
  const viewOf = (data: Bytes) => new DataView(data.buffer, data.byteOffset, data.byteLength)

  // A long row carries on through other pages.
  const wholeRow = (data: Bytes, view: DataView, total: number, at: number) => {
    const most = usable - 35
    if (total <= most) return data.subarray(at, at + total)
    const least = Math.floor(((usable - 12) * 32) / 255) - 23
    const fitting = least + ((total - least) % (usable - 4))
    const here = fitting <= most ? fitting : least
    const row = new Uint8Array(total)
    row.set(data.subarray(at, at + here))
    let next = view.getUint32(at + here)
    for (let done = here; next && done < total; done += usable - 4) {
      const more = page(next)
      row.set(more.subarray(4, 4 + Math.min(usable - 4, total - done)), done)
      next = viewOf(more).getUint32(0)
    }
    return row
  }

  const walk = (root: number, visit: (row: () => Bytes, rowId: number) => void) => {
    const data = page(root)
    const view = viewOf(data)
    const start = root === 1 ? 100 : 0
    const kind = data[start]
    if (kind !== LEAF && kind !== BRANCH) throw new Error('Part of this database is damaged.')
    const cells = view.getUint16(start + 3)
    for (let index = 0; index < cells; index += 1) {
      const cell = view.getUint16(start + (kind === LEAF ? 8 : 12) + index * 2)
      if (kind === BRANCH) {
        walk(view.getUint32(cell), visit)
        continue
      }
      const [total, afterTotal] = varint(data, cell)
      const [rowId, at] = varint(data, afterTotal)
      visit(() => wholeRow(data, view, total, at), rowId)
    }
    if (kind === BRANCH) walk(view.getUint32(start + 8), visit)
  }

  const pick = (row: Bytes, places: number[]) => {
    const values: Value[] = places.map(() => null)
    const last = Math.max(...places)
    const [length, first] = varint(row, 0)
    let next = first
    let body = length
    for (let column = 0; next < length && column <= last; column += 1) {
      const [type, after] = varint(row, next)
      next = after
      const width = widthOf(type)
      const place = places.indexOf(column)
      if (place >= 0) values[place] = decode(type, row.subarray(body, body + width))
      body += width
    }
    return values
  }

  const tables = new Map<string, { root: number; columns: ReturnType<typeof columnsOf> }>()
  walk(1, (row) => {
    const [type, name, root, sql] = pick(row(), [0, 1, 3, 4])
    if (type === 'table') {
      tables.set(String(name).toLowerCase(), {
        root: Number(root),
        columns: columnsOf(String(sql)),
      })
    }
  })

  return {
    has: (table) => tables.has(table.toLowerCase()),
    each: (table, names, use, wanted) => {
      const found = tables.get(table.toLowerCase())
      if (!found) return
      const places = names.map((name) =>
        found.columns.findIndex((column) => column.name === name.toLowerCase())
      )
      const ids = places.flatMap((place, index) => (found.columns[place]?.isRowId ? [index] : []))
      walk(found.root, (row, rowId) => {
        if (wanted && !wanted(rowId)) return
        const values = pick(row(), places)
        ids.forEach((index) => (values[index] = rowId))
        use(values, rowId)
      })
    },
  }
}
