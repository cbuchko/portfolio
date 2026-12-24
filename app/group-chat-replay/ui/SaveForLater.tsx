import { useEffect, useRef, useState } from 'react'
import { saveFiles } from '../share/send'
import { PackRecap } from './SaveRecap'

// For whoever makes the replay before everyone is there to watch it.
export function SaveForLater({
  pack,
  onBusy,
  onSaved,
}: {
  pack: PackRecap
  onBusy: (busy: boolean) => void
  onSaved: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [part, setPart] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const signal = useRef({ cancelled: false })

  useEffect(() => {
    const current = { cancelled: false }
    signal.current = current
    return () => {
      current.cancelled = true
    }
  }, [])

  const press = async () => {
    if (file) {
      saveFiles([file])
      return
    }
    const working = signal.current
    setFailed(false)
    setPart(0)
    onBusy(true)
    try {
      const made = await pack(working, (next) => !working.cancelled && setPart(next))
      if (!made || working.cancelled) return
      saveFiles([made])
      setFile(made)
      onSaved()
    } catch (error) {
      console.error('Could not save the replay for later', error)
      if (!working.cancelled) setFailed(true)
    } finally {
      if (!working.cancelled) {
        setPart(null)
        onBusy(false)
      }
    }
  }

  return (
    <div className="gcw-intro-later">
      <p role="status">
        {file
          ? 'It’s in your downloads. Open it when everyone’s together.'
          : failed
            ? 'That didn’t save.'
            : ''}
      </p>
      <button
        type="button"
        className="gcw-link gcw-save-recap"
        disabled={part !== null}
        onClick={() => void press()}
      >
        {part !== null
          ? `Getting it ready ${Math.round(part * 100)}%`
          : file
            ? 'Save it again'
            : failed
              ? 'Try again'
              : 'Save it for later'}
      </button>
    </div>
  )
}
