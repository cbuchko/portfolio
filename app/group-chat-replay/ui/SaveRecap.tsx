import { useEffect, useRef, useState } from 'react'
import { canShareReplay, saveFiles, shareFiles } from '../share/send'

export type PackRecap = (
  signal: { cancelled: boolean },
  onPart: (part: number) => void
) => Promise<File | null>

export type Packing = { at: 'saved' | 'ready'; file: File } | { at: 'failed' } | null

// The share sheet only opens straight after a tap. When making the file took longer than that, it
// takes a second tap to send. Browsers without a share sheet download it.
export function SaveRecap({
  pack,
  secondary = false,
  onReady,
}: {
  pack: PackRecap
  secondary?: boolean
  onReady: (packing: Packing) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [part, setPart] = useState<number | null>(null)
  const signal = useRef({ cancelled: false })

  useEffect(() => {
    const current = { cancelled: false }
    signal.current = current
    return () => {
      current.cancelled = true
    }
  }, [])

  const send = async (made: File) => {
    if (canShareReplay(made)) {
      onReady({ at: 'ready', file: made })
      if (await shareFiles([made])) onReady({ at: 'saved', file: made })
      return
    }
    saveFiles([made])
    onReady({ at: 'saved', file: made })
  }

  const press = async () => {
    if (file) {
      void send(file)
      return
    }
    const working = signal.current
    onReady(null)
    setPart(0)
    try {
      const made = await pack(working, (next) => !working.cancelled && setPart(next))
      if (!made || working.cancelled) return
      setFile(made)
      if (canShareReplay(made) && !navigator.userActivation?.isActive)
        onReady({ at: 'ready', file: made })
      else void send(made)
    } catch (error) {
      console.error('Could not save the recap', error)
      if (!working.cancelled) onReady({ at: 'failed' })
    } finally {
      if (!working.cancelled) setPart(null)
    }
  }

  return (
    <button
      type="button"
      className={`gcw-save-recap ${secondary ? 'gcw-link' : 'gcw-btn'}`}
      disabled={part !== null}
      onClick={() => void press()}
    >
      {part !== null
        ? `Getting ready ${Math.round(part * 100)}%`
        : file && canShareReplay(file)
          ? 'Share the replay'
          : file
            ? 'Save it again'
            : 'Share the whole replay'}
    </button>
  )
}
