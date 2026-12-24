'use client'

import { createContext, useContext } from 'react'
import { ChatSnippet } from '../stats/types'

export type ThreadFocusValue = {
  openThread: (message: ChatSnippet) => void
}

export const ThreadFocusContext = createContext<ThreadFocusValue>({ openThread: () => undefined })

// Kept apart from openThread, so only what pauses for a thread listens for one.
export const ThreadOpenContext = createContext(false)

export const useThreadOpen = () => useContext(ThreadOpenContext)

export const useThreadFocus = () => useContext(ThreadFocusContext)
