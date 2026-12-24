// Anything that can be read a piece at a time: a file, or a locked one that unlocks as it is read.
export type Readable = {
  size: number
  slice: (from: number, to: number) => { arrayBuffer: () => Promise<ArrayBuffer> }
}

export type Bytes = Uint8Array<ArrayBuffer>

export const readBytes = async (from: Readable, start = 0, end = from.size): Promise<Bytes> =>
  new Uint8Array(await from.slice(start, end).arrayBuffer())

export const toText = (bytes: Uint8Array) => new TextDecoder().decode(bytes)
