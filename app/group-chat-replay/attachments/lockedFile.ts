import { keyedFile } from '../backup/unlock'

// A photo or video from a locked backup. Looking at the start of it unlocks only the start, and
// all of it is unlocked when something needs to show it.
export class LockedFile {
  readonly size: number
  readonly lastModified: number
  private readonly inside: ReturnType<typeof keyedFile>
  private opened: WeakRef<File> | null = null
  private opening: Promise<File> | null = null

  constructor(
    readonly name: string,
    readonly type: string,
    file: File,
    key: CryptoKey
  ) {
    this.size = file.size
    this.lastModified = file.lastModified
    this.inside = keyedFile(file, key)
  }

  slice(from: number, to: number) {
    return this.inside.part.slice(from, to)
  }

  open(): Promise<File> {
    const open = this.opened?.deref()
    if (open) return Promise.resolve(open)
    this.opening ??= this.inside
      .whole()
      .then((bytes) => {
        const { name, type, lastModified } = this
        const file = new File([bytes], name, { type, lastModified })
        this.opened = new WeakRef(file)
        return file
      })
      .finally(() => {
        this.opening = null
      })
    return this.opening
  }
}

export type LocalFile = File | LockedFile

export const openFile = (file: LocalFile): Promise<File> =>
  file instanceof LockedFile ? file.open() : Promise.resolve(file)
