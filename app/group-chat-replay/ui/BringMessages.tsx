'use client'

import { ChangeEvent, DragEvent, FormEvent, useMemo, useRef, useState } from 'react'
import { Brought, fromDropped, fromPicked } from '../backup/brought'
import type { ChatChoice } from '../backup/session'
import { replayUrl } from '../share/send'
import { BackupStep, BackupWhy, Computer, Route, stepsFor } from './BackupGuide'
import { Progress } from './LoadingPage'
import type { MessagesState } from './useMessages'

// Fewer than this can be read at a glance.
const SEARCHED = 8

export const isWindows = () => /win/i.test(navigator.platform)
const isPhone = () =>
  window.matchMedia('(pointer: coarse)').matches &&
  !window.matchMedia('(any-pointer: fine)').matches

const people = (chat: ChatChoice) =>
  `${chat.people} people · ${chat.messages.toLocaleString()} ${chat.messages === 1 ? 'message' : 'messages'}`

function Password({ wrong, onUnlock }: { wrong: boolean; onUnlock: (password: string) => void }) {
  const [password, setPassword] = useState('')
  const [forgot, setForgot] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (password) onUnlock(password)
  }
  return (
    <>
      <div className="gcw-section-head">
        <h2>This backup has a password</h2>
        <p className="gcw-body">
          It’s the one someone made up when they first encrypted a backup on this computer. It isn’t
          the iPhone’s passcode. Nothing you type here leaves this computer.
        </p>
      </div>
      <form className="gcw-unlock" onSubmit={submit}>
        <input
          type="password"
          value={password}
          aria-label="Backup password"
          placeholder="Backup password"
          autoComplete="off"
          autoFocus
          aria-invalid={wrong && !password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button type="submit" className="gcw-btn" disabled={!password}>
          Unlock
        </button>
      </form>
      <p className="gcw-error" role="alert">
        {wrong && !password ? 'That password didn’t work. Try another.' : ''}
      </p>
      {forgot ? (
        <p className="gcw-body gcw-forgot">
          On the iPhone, open Settings, then General, then Transfer or Reset iPhone. Tap Reset, then
          Reset All Settings. Photos and messages stay, but Wi-Fi passwords and settings like the
          wallpaper are cleared. Then make a new backup, without encrypting it.
        </p>
      ) : (
        <button type="button" className="gcw-link" onClick={() => setForgot(true)}>
          I don’t know it
        </button>
      )}
    </>
  )
}

function Choose({ chats, onChoose }: { chats: ChatChoice[]; onChoose: (id: number) => void }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const wanted = query.trim().toLowerCase()
    return wanted ? chats.filter((chat) => chat.title.toLowerCase().includes(wanted)) : chats
  }, [chats, query])
  return (
    <>
      <div className="gcw-section-head">
        <h2>Which chat are we replaying?</h2>
      </div>
      {chats.length > SEARCHED && (
        <input
          type="search"
          className="gcw-pick-search"
          value={query}
          aria-label="Find a chat"
          placeholder="Find a chat"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <ul className="gcw-pick">
        {shown.map((chat) => (
          <li key={chat.id}>
            <button type="button" onClick={() => onChoose(chat.id)}>
              <strong>{chat.title}</strong>
              <span>{people(chat)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!shown.length && (
        <p className="gcw-body" role="status">
          No chats with that name
        </p>
      )}
    </>
  )
}

function OnPhone() {
  const [copied, setCopied] = useState(false)
  const send = async () => {
    const url = replayUrl()
    if (navigator.share) {
      await navigator.share({ title: 'Group Chat Replay', url }).catch(() => undefined)
      return
    }
    await navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => undefined
    )
  }
  return (
    <>
      <div className="gcw-section-head">
        <h2>This part needs a computer</h2>
        <p className="gcw-body">
          A replay is made from an iPhone backup on a Mac or PC. Once it’s made, it opens on any
          phone, and only one person in the chat has to do it.
        </p>
      </div>
      <button type="button" className="gcw-btn gcw-btn-big" onClick={() => void send()}>
        {copied ? 'Link copied' : 'Send the link to a computer'}
      </button>
    </>
  )
}

export function BringMessages({
  state,
  error,
  opening,
  onBring,
  onUnlock,
  onChoose,
  onClose,
  onSent,
  onBack,
}: {
  state: MessagesState
  error: string | null
  // A recap that somebody sent is being opened.
  opening: boolean
  onBring: (brought: Brought, windows: boolean) => void
  onUnlock: (password: string) => void
  onChoose: (id: number) => void
  onClose: () => void
  // A phone gets a page of its own for the file it was sent.
  onSent: () => void
  onBack: () => void
}) {
  const [computer, setComputer] = useState<Computer>(() => (isWindows() ? 'windows' : 'mac'))
  const [over, setOver] = useState(false)
  const [phone] = useState(isPhone)
  // The reason for all this comes first, and then the steps.
  const [step, setStep] = useState(0)
  const [route, setRoute] = useState<Route>('make')
  const start = (chosen: Route) => {
    setRoute(chosen)
    setStep(1)
  }
  const folderRef = useRef<HTMLInputElement>(null)
  const windows = computer === 'windows'
  const steps = stepsFor(route, computer)

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    onBring(fromDropped(event.dataTransfer, 'backup'), windows)
  }

  const pickFolder = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    if (files.length) onBring(fromPicked(files, 'backup'), windows)
  }

  const waiting = state.at === 'waiting'
  const why = waiting && !phone && !step

  return (
    <main
      className={`gcw-step gcw-bring gcw-messages is-${state.at} ${over ? 'is-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={onDrop}
    >
      {state.at === 'opening' && <Progress label="Opening your messages" part={state.part} />}
      {state.at === 'locked' && <Password wrong={state.wrong} onUnlock={onUnlock} />}
      {state.at === 'choosing' && <Choose chats={state.chats} onChoose={onChoose} />}
      {waiting && phone && <OnPhone />}
      {why && <BackupWhy onStart={() => start('make')} onHaveOne={() => start('have')} />}
      {waiting && !phone && step > 0 && (
        <BackupStep
          key={step}
          steps={steps}
          step={step}
          computer={computer}
          onComputer={setComputer}
          dropCard={
            <div className="gcw-bring-card">
              <svg className="gcw-bring-icon" viewBox="0 0 40 40" aria-hidden="true">
                <path d="M2 31V9a4 4 0 0 1 4-4h8l5 5h15a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" />
                <path d="M20 17v11M15 23.5l5 5 5-5" />
              </svg>
              <strong>Drop the folder here</strong>
              <span>or</span>
              <button type="button" className="gcw-btn" onClick={() => folderRef.current?.click()}>
                Choose the folder
              </button>
              <small>
                Your browser will call this an upload, but the folder stays on this computer.
              </small>
            </div>
          }
        />
      )}
      <input
        type="file"
        multiple
        hidden
        ref={(node) => {
          folderRef.current = node
          node?.setAttribute('webkitdirectory', '')
        }}
        onChange={pickFolder}
      />

      {(waiting || state.at === 'choosing') && (
        <p className="gcw-error" role="alert">
          {error}
        </p>
      )}

      {!why && (
        <div className="gcw-step-foot">
          <button
            type="button"
            className="gcw-btn gcw-btn-secondary"
            onClick={!waiting ? onClose : step ? () => setStep(step - 1) : onBack}
          >
            Back
          </button>
          {waiting && step > 0 && step < steps.length && (
            <button type="button" className="gcw-btn" onClick={() => setStep(step + 1)}>
              {steps[step - 1].next ?? 'Done, next'}
            </button>
          )}
        </div>
      )}
      {waiting && !step && (
        <div className="gcw-bring-links">
          {!phone && (
            <button type="button" className="gcw-link" onClick={onBack}>
              Back
            </button>
          )}
          {phone ? (
            <button type="button" className="gcw-link" onClick={onSent}>
              I was sent a replay
            </button>
          ) : (
            <label className="gcw-link">
              <input
                type="file"
                disabled={opening}
                onChange={(event) => {
                  const [file] = event.target.files ?? []
                  event.target.value = ''
                  if (file) onBring(fromPicked([file], 'replay'), windows)
                }}
              />
              {opening ? 'Opening…' : 'Open a replay'}
            </label>
          )}
        </div>
      )}
    </main>
  )
}
