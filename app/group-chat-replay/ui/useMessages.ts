import { useCallback, useEffect, useRef, useState } from 'react'
import type { Folder } from '../backup/folder'
import { ChatChoice, OpenAnswer, Session, startSession } from '../backup/session'

export type MessagesState =
  | { at: 'waiting' }
  | { at: 'opening'; part: number }
  | { at: 'locked'; wrong: boolean }
  | { at: 'choosing'; chats: ChatChoice[] }

const NOT_FOUND =
  'That folder doesn’t have your messages. Drag the one Finder highlighted, with the long jumbled name.'
const NOT_FOUND_WINDOWS =
  'That folder doesn’t have your messages. Drag the one with the long jumbled name.'
const EMPTY_MAC = 'Your group chats aren’t saved on this Mac. Bring your iPhone’s backup instead.'
const EMPTY_BACKUP = 'There are no group chats in that backup.'

// The folder of messages someone brought, and how far along opening it is. It stays open while the
// chat is being set up, so going back to pick another one is instant.
export const useMessages = () => {
  const [state, setState] = useState<MessagesState>({ at: 'waiting' })
  const [error, setError] = useState<string | null>(null)
  const session = useRef<Session | null>(null)
  const turn = useRef(0)

  const close = useCallback(() => {
    turn.current += 1
    session.current?.close()
    session.current = null
    setState({ at: 'waiting' })
    setError(null)
  }, [])

  useEffect(
    () => () => {
      session.current?.close()
    },
    []
  )

  const run = async (
    work: (onPart: (part: number) => void) => Promise<OpenAnswer>,
    empty: string
  ) => {
    const mine = turn.current
    setState({ at: 'opening', part: 0 })
    const answer = await work((part) => {
      if (turn.current === mine) setState({ at: 'opening', part })
    })
    if (turn.current !== mine) return
    if ('locked' in answer) setState({ at: 'locked', wrong: answer.wrong })
    else if (answer.chats.length) setState({ at: 'choosing', chats: answer.chats })
    else throw new Error(empty)
  }

  const emptyText = useRef(EMPTY_BACKUP)

  // It might turn out to be something else entirely, and be dealt with already.
  const open = async (find: () => Promise<Folder | 'handled' | null>, windows: boolean) => {
    close()
    const mine = turn.current
    setState({ at: 'opening', part: 0 })
    try {
      const folder = await find()
      if (turn.current !== mine) return
      if (folder === 'handled') {
        close()
        return
      }
      if (!folder) throw new Error(windows ? NOT_FOUND_WINDOWS : NOT_FOUND)
      emptyText.current = folder.kind === 'mac' ? EMPTY_MAC : EMPTY_BACKUP
      const opened = startSession(folder)
      session.current = opened
      await run((onPart) => opened.open(null, onPart), emptyText.current)
    } catch (problem) {
      if (turn.current !== mine) return
      close()
      setError(problem instanceof Error ? problem.message : 'That folder could not be opened.')
    }
  }

  const unlock = async (password: string) => {
    const opened = session.current
    if (!opened) return
    const mine = turn.current
    try {
      await run((onPart) => opened.open(password, onPart), emptyText.current)
    } catch (problem) {
      if (turn.current !== mine) return
      close()
      setError(problem instanceof Error ? problem.message : 'That backup could not be unlocked.')
    }
  }

  return { state, error, open, unlock, close, session }
}
