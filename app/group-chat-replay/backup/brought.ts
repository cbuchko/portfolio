import { isReplay, isReplayFile } from '../share/recapFile'
import { Folder, folderFromDrop, folderFromList } from './folder'

/*
 * Whatever someone picks or drops, wherever they do it. Every place that takes a replay also takes
 * a backup, and the other way around, so mixing them up still gets people where they meant to go.
 */

export type Brought = {
  // What the place they used was asking for.
  wanted: 'replay' | 'backup'
  // Not in any folder.
  loose: File[]
  findFolder: () => Promise<Folder | null>
  // For a whole Desktop or Downloads with a replay in it.
  findReplay: () => Promise<File | null>
}

const MOST_LOOKED_AT = 60

export const newestReplay = async (files: File[]) => {
  const newest = [...files].sort((a, b) => b.lastModified - a.lastModified).slice(0, MOST_LOOKED_AT)
  const replays = await Promise.all(newest.map(isReplay))
  return newest.find((_, index) => replays[index]) ?? null
}

export const fromPicked = (files: File[], wanted: Brought['wanted']): Brought => ({
  wanted,
  loose: files.filter((file) => !file.webkitRelativePath),
  findFolder: () => folderFromList(files),
  findReplay: () => newestReplay(files.filter(isReplayFile)),
})

const filesIn = async (folder: FileSystemDirectoryEntry) => {
  const reader = folder.createReader()
  const files: Array<Promise<File | null>> = []
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve) =>
      reader.readEntries(resolve, () => resolve([]))
    )
    if (!batch.length) break
    batch
      .filter((entry) => entry.isFile && isReplayFile(entry))
      .forEach((entry) =>
        files.push(
          new Promise((resolve) =>
            (entry as FileSystemFileEntry).file(resolve, () => resolve(null))
          )
        )
      )
  }
  return (await Promise.all(files)).flatMap((file) => file ?? [])
}

// All of it is gone from the event once the drop is over, so this has to run right away.
export const fromDropped = (data: DataTransfer, wanted: Brought['wanted']): Brought => {
  const entries = [...data.items].flatMap((item) => item.webkitGetAsEntry?.() ?? [])
  const loose = [...data.files]
  const folders = entries.filter((entry) => entry.isDirectory) as FileSystemDirectoryEntry[]
  return {
    wanted,
    loose,
    findFolder: async () => (await folderFromDrop(entries)) ?? folderFromList(loose),
    findReplay: async () => newestReplay((await Promise.all(folders.map(filesIn))).flat()),
  }
}

// One of the files inside a backup, which is no use without the rest.
export const isPartOfBackup = ({ name }: File) =>
  /^((manifest|info|status)\.(plist|db)|[0-9a-f]{40})$/i.test(name)
