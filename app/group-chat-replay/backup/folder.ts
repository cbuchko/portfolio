/*
 * Finds the messages in whatever folder someone brings: one iPhone's backup, the folder all of
 * them are in, or a Mac's own Messages folder. A backup has tens of thousands of files, so a
 * dropped folder is asked for the few that matter and never listed.
 */

export type Folder = {
  kind: 'backup' | 'mac'
  file: (path: string) => Promise<File | null>
}

export const BACKUP = {
  messages: '3d/3d0d7e5fb2ce288813306e4d4636395e047a3d28',
  contacts: '31/31bb7ba8914766d4ba40d6dfb6113c8b614be442',
  manifest: 'Manifest.plist',
  list: 'Manifest.db',
}
export const MAC = { messages: 'chat.db', changes: 'chat.db-wal' }

const DEEPEST = 3
const MOST_FOLDERS = 200

type Reader = Folder['file']
type Found = Folder & { madeAt: number }

const recognise = async (file: Reader): Promise<Found | null> => {
  const [backup, mac] = await Promise.all([file(BACKUP.messages), file(MAC.messages)])
  if (backup) {
    const manifest = await file(BACKUP.manifest)
    return { kind: 'backup', file, madeAt: (manifest ?? backup).lastModified }
  }
  return mac && { kind: 'mac', file, madeAt: mac.lastModified }
}

// With a few to choose from, the latest one.
const latest = (found: Found[]): Folder | null =>
  found.sort((a, b) => b.madeAt - a.madeAt)[0] ?? null

export const folderFromList = async (files: File[]) => {
  const byPath = new Map(files.map((file) => [file.webkitRelativePath || file.name, file]))
  const roots = new Set<string>()
  byPath.forEach((_, path) => {
    for (const name of [BACKUP.messages, MAC.messages]) {
      if (path === name || path.endsWith(`/${name}`)) roots.add(path.slice(0, -name.length))
    }
  })
  const found = await Promise.all(
    [...roots].map((root) => recognise(async (path) => byPath.get(root + path) ?? null))
  )
  return latest(found.flatMap((folder) => folder ?? []))
}

const readerFor =
  (folder: FileSystemDirectoryEntry): Reader =>
  (path) =>
    new Promise((resolve) => {
      const none = () => resolve(null)
      folder.getFile(path, {}, (entry) => (entry as FileSystemFileEntry).file(resolve, none), none)
    })

const foldersIn = async (folder: FileSystemDirectoryEntry) => {
  const reader = folder.createReader()
  const inside: FileSystemDirectoryEntry[] = []
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve) =>
      reader.readEntries(resolve, () => resolve([]))
    )
    if (!batch.length || inside.length > MOST_FOLDERS) return inside.slice(0, MOST_FOLDERS)
    batch.forEach((entry) => {
      if (entry.isDirectory) inside.push(entry as FileSystemDirectoryEntry)
    })
  }
}

export const folderFromDrop = async (dropped: FileSystemEntry[]) => {
  let level = dropped.flatMap((entry) =>
    entry.isDirectory ? (entry as FileSystemDirectoryEntry) : []
  )
  for (let depth = 0; level.length && depth < DEEPEST; depth += 1) {
    const found = await Promise.all(level.map((folder) => recognise(readerFor(folder))))
    const best = latest(found.flatMap((folder) => folder ?? []))
    if (best) return best
    level = (await Promise.all(level.map(foldersIn))).flat().slice(0, MOST_FOLDERS)
  }
  return null
}
