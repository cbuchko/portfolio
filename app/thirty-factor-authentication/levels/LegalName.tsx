import { useState } from 'react'
import { ContentProps, ControlProps } from './types'
import { PlayerInformation } from '../player-constants'
import { TextInput } from '../components/TextInput'
import Image from 'next/image'
import classNames from 'classnames'
import { captureTfaHelperUsed, setTfaAttemptContext } from '../analytics'

const NAME_SUFFIXES = new Set(['jr', 'jr.', 'sr', 'sr.', 'ii', 'iii', 'iv', 'junior', 'senior'])
const NAME_ATTEMPT_MAX = 80

/** Same-width redaction per word so letter counts never leak. Suffixes get a shorter block. */
const redactNameTokens = (fullName: string) =>
  fullName
    .replace(/,/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (NAME_SUFFIXES.has(word.toLocaleLowerCase()) ? 'suffix' : 'word'))

/** iOS/Android smart punctuation uses ’ (U+2019), not the ASCII ' in O'Brien. */
const foldLegalName = (value: string) =>
  value
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201B\u2032\u00B4`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase()

const syncNameAttempt = (input: string) => {
  setTfaAttemptContext({
    name_attempt: foldLegalName(input).slice(0, NAME_ATTEMPT_MAX),
    name_len: input.length,
  })
}

const legalNameAdvanceRef = { current: () => {} }

export const LegalNameContent = ({
  playerId,
  validateAdvance,
  cancelAdvance,
  handleLevelAdvance,
  layout,
}: ContentProps) => {
  const [nameInput, setNameInput] = useState('')
  const [misses, setMisses] = useState(0)
  const player = PlayerInformation[playerId]
  const inputTarget = player.fullNameAliases
  const showForgotName = misses >= 2

  const nameMatches = (input: string) =>
    !!inputTarget.find((alias) => foldLegalName(alias) === foldLegalName(input))

  const openLegalNameSearch = () => {
    captureTfaHelperUsed('legal_name_google')
    const query = encodeURIComponent(`${player.name} legal name`)
    window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener,noreferrer')
  }

  const handleInputChange = (input: string) => {
    setNameInput(input)
    syncNameAttempt(input)
    if (nameMatches(input)) {
      validateAdvance()
    } else {
      cancelAdvance()
    }
  }

  const tryAdvance = () => {
    syncNameAttempt(nameInput)
    if (!nameMatches(nameInput)) setMisses((n) => n + 1)
    handleLevelAdvance()
  }
  legalNameAdvanceRef.current = tryAdvance

  return (
    <>
      <p className="text-lg">We have lost your name in our records. Please re-confirm your full legal name.</p>
      <div className="mt-3 flex items-center gap-3 border border-gray-300 bg-gray-50 px-3 py-2 mb-2">
        <Image
          src={`/thirty-factor-authentication/portraits/${player.license.headshot}`}
          alt=""
          width={48}
          height={48}
          className="h-12 w-12 shrink-0 rounded-full border border-gray-300 object-cover"
        />
        <div className="min-w-0 grow">
          <div className="text-[10px] font-semibold tracking-[0.14em] text-gray-500 uppercase">
            Name on file
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5" aria-hidden>
            {redactNameTokens(player.fullName).map((kind, idx) => (
              <span
                key={idx}
                className={classNames('inline-block h-2.5 rounded-[1px] bg-gray-800', {
                  'w-11': kind === 'word',
                  'w-5': kind === 'suffix',
                })}
              />
            ))}
          </div>
        </div>
      </div>
      <TextInput
        value={nameInput}
        placeholder="Enter your full legal name..."
        onChange={handleInputChange}
        onSubmit={tryAdvance}
      />
      {showForgotName && (
        <button
          type="button"
          className={classNames('mt-4 text-sm underline cursor-pointer text-left', {
            'min-h-11': layout.isNarrow,
          })}
          onClick={openLegalNameSearch}
        >
          Forgot your name?
        </button>
      )}
      {/* Warms the lazy Post-It font (next level) so the notes don't flash a fallback face. */}
      <span aria-hidden className="liebe-heide absolute opacity-0 pointer-events-none select-none">
        Aa
      </span>
    </>
  )
}

export const LegalNameControls = (_props: ControlProps) => {
  return (
    <>
      <div className="grow" />
      <button className="auth-button auth-button-primary" onClick={() => legalNameAdvanceRef.current()}>
        Submit
      </button>
    </>
  )
}
