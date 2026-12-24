'use client'

import { ReactNode, useState } from 'react'
import { BackupPicture, FinderFace, PictureName, YellowFolder } from './BackupPictures'

export type Computer = 'mac' | 'windows'

// One thing to do, and anything that only helps some people under it in smaller words. {icon} is
// where Finder's or File Explorer's own icon goes. {paths} puts the lines to copy right under it.
type Line = { say: string; more?: string }
type Help = { ask: string; lines: Line[] }
type Step = {
  title: string
  lines: Line[]
  // Each line's number is also on the picture. The last step has the place to drop the folder instead.
  picture?: PictureName
  next?: string
  help?: Help[]
}

// Someone with a backup already only has to find it.
export type Route = 'make' | 'have'

const PATHS: Record<Computer, string[]> = {
  mac: ['~/Library/Application Support/MobileSync/Backup'],
  windows: [
    '%USERPROFILE%\\Apple\\MobileSync\\Backup',
    '%AppData%\\Apple Computer\\MobileSync\\Backup',
  ],
}

const NOT_SHOWING: Help = {
  ask: 'I don’t see my iPhone',
  lines: [
    { say: 'Unlock the iPhone, so its home screen is showing.' },
    { say: 'Unplug the cable, then plug it back in.', more: 'Tap Trust if it asks.' },
    { say: 'Still nothing? Try another cable.', more: 'Some only charge.' },
  ],
}

// Getting to the folder without the iPhone. It's only a folder, wherever the backup was made from.
const OPEN_FOLDER: Record<Computer, Line[]> = {
  mac: [
    { say: 'Click Finder {icon} at the bottom of the screen.' },
    {
      say: 'Click Go, then Go to Folder.',
      more: 'Go is in the row of words at the very top of the screen.',
    },
    { say: 'Copy this line, paste it in the box that opens and press Return. {paths}' },
  ],
  windows: [
    { say: 'Click File Explorer {icon} at the bottom of the screen.' },
    { say: 'Click the empty part of the long box at the top of that window.' },
    {
      say: 'Copy the first line, paste it in that box and press Enter. {paths}',
      more: 'If it isn’t found, use the second line.',
    },
  ],
}

const CHOOSING: Record<Computer, Help> = {
  mac: {
    ask: 'I’d rather choose it',
    lines: [
      { say: 'Copy this line, then click Choose the folder. {paths}' },
      {
        say: 'Hold Command and Shift and press G.',
        more: 'Do it in the window that opens. Then paste the line and press Return.',
      },
      { say: 'Click Upload.' },
    ],
  },
  windows: {
    ask: 'I’d rather choose it',
    lines: [
      { say: 'Copy the first line, then click Choose the folder. {paths}' },
      {
        say: 'Paste it in the Folder box and press Enter.',
        more: 'It’s at the bottom of the window that opens. If it isn’t found, use the second line.',
      },
      { say: 'Click Upload.' },
    ],
  },
}

const CONNECT: Record<Computer, Step> = {
  mac: {
    title: 'Connect the iPhone',
    picture: 'connect',
    lines: [
      { say: 'Plug the iPhone into this Mac.', more: 'Use the cable you charge it with.' },
      {
        say: 'If the iPhone asks, tap Trust.',
        more: 'Then type the passcode you unlock it with. If the Mac asks too, click Allow or Trust.',
      },
      { say: 'Click Finder {icon} at the bottom of the screen.' },
      { say: 'Click your iPhone in the list on the left.', more: 'It’s under Locations.' },
    ],
    help: [NOT_SHOWING],
  },
  windows: {
    title: 'Connect the iPhone',
    picture: 'connect',
    lines: [
      { say: 'Plug the iPhone into this PC.', more: 'Use the cable you charge it with.' },
      {
        say: 'If the iPhone asks, tap Trust.',
        more: 'Then type the passcode you unlock it with.',
      },
      {
        say: 'Open the Apple Devices app.',
        more: 'It’s free in the Microsoft Store. If you already use iTunes, open that instead.',
      },
      {
        say: 'Click your iPhone.',
        more: 'In iTunes, it’s a little phone button near the top.',
      },
    ],
    help: [NOT_SHOWING],
  },
}

const BACK_UP: Record<Computer, Step> = {
  mac: {
    title: 'Back it up',
    picture: 'backUp',
    next: 'It’s backed up',
    lines: [
      { say: 'Click “Back up all of the data on your iPhone to this Mac”.' },
      {
        say: 'Click Back Up Now.',
        more: 'If it offers to encrypt the backup, you can say no.',
      },
      {
        say: 'Wait until it shows today’s date.',
        more: 'Leave the iPhone plugged in. A full phone can take an hour or more.',
      },
    ],
  },
  windows: {
    title: 'Back it up',
    picture: 'backUp',
    next: 'It’s backed up',
    lines: [
      {
        say: 'Pick the choice that backs up to this computer, not iCloud.',
        more: 'It’s under General, or Summary in iTunes.',
      },
      {
        say: 'Click Back Up Now.',
        more: 'If it offers to encrypt the backup, you can say no.',
      },
      {
        say: 'Wait until it shows today’s date.',
        more: 'Leave the iPhone plugged in. A full phone can take an hour or more.',
      },
    ],
  },
}

const FIND: Record<Computer, Step> = {
  mac: {
    title: 'Find the backup',
    picture: 'manage',
    next: 'I see a folder',
    lines: [
      { say: 'Click Manage Backups.', more: 'It’s in that same window.' },
      {
        say: 'Right-click the newest backup in the list.',
        more: 'You can also hold the Control key and click it.',
      },
      { say: 'Click Show in Finder.', more: 'A window opens with your backup in it.' },
    ],
    help: [{ ask: 'I can’t find it', lines: OPEN_FOLDER.mac }],
  },
  windows: {
    title: 'Find the backup',
    picture: 'manage',
    next: 'I see a folder',
    lines: [
      { say: 'Click Manage Backups.', more: 'It’s in that same window.' },
      { say: 'Right-click the newest backup in the list.' },
      { say: 'Click Show in Explorer.', more: 'A window opens with your backup in it.' },
    ],
    help: [{ ask: 'I can’t find it', lines: OPEN_FOLDER.windows }],
  },
}

const findOwn = (computer: Computer): Step => {
  const here = computer === 'mac' ? 'this Mac' : 'this PC'
  return {
    title: 'Find your backup',
    picture: 'goTo',
    next: 'I see a folder',
    lines: OPEN_FOLDER[computer],
    help: [
      {
        ask: 'I can’t find it',
        lines: [
          { say: 'Check that you copied the whole line, then try again.' },
          { say: `Backups in iCloud aren’t on ${here}, so they won’t show up.` },
          {
            say: `Still nothing? There’s no backup on ${here} yet.`,
            more: 'Click Back, then Show me how, and we’ll make one.',
          },
        ],
      },
    ],
  }
}

const drop = (computer: Computer): Step => ({
  title: 'Drag the backup here',
  lines: [
    {
      say: 'Look for the folder with a long jumble of letters and numbers for a name.',
      more: 'If there are a few, pick the one with the newest date. Don’t open it.',
    },
    { say: 'Move that window aside, so you can see this page too.' },
    {
      say: 'Drag the folder onto this page.',
      more: 'Click it and keep holding, move it over here, then let go.',
    },
  ],
  help: [CHOOSING[computer]],
})

export const stepsFor = (route: Route, computer: Computer): Step[] =>
  route === 'have'
    ? [findOwn(computer), drop(computer)]
    : [CONNECT[computer], BACK_UP[computer], FIND[computer], drop(computer)]

const Path = ({ children }: { children: string }) => {
  const [copied, setCopied] = useState(false)
  const copy = () =>
    void navigator.clipboard.writeText(children).then(
      () => setCopied(true),
      () => undefined
    )
  return (
    <div className="gcw-guide-path">
      <code>{children}</code>
      <button type="button" className="gcw-btn gcw-btn-secondary" onClick={copy}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

const Instruction = ({ line, computer }: { line: Line; computer: Computer }) => {
  const [words, paths] = line.say.split('{paths}')
  const [before, after] = words.split('{icon}')
  return (
    <li>
      {before}
      {after !== undefined && (
        <svg className="gcw-guide-icon" viewBox="0 0 58 58" aria-hidden="true">
          {computer === 'mac' ? <FinderFace /> : <YellowFolder />}
        </svg>
      )}
      {after}
      {paths !== undefined && PATHS[computer].map((path) => <Path key={path}>{path}</Path>)}
      {line.more && <small>{line.more}</small>}
    </li>
  )
}

// Why any of this is needed, before asking for it.
export function BackupWhy({ onStart, onHaveOne }: { onStart: () => void; onHaveOne: () => void }) {
  return (
    <>
      <div className="gcw-section-head gcw-why">
        <h2>First, we need an iPhone backup</h2>
        <p className="gcw-body">
          Apple doesn’t let websites read your messages, so this is a bit roundabout, but it’s the
          only way in and the replay is worth it.
        </p>
      </div>
      <div className="gcw-why-choices">
        <button type="button" className="gcw-btn gcw-btn-big" onClick={onStart}>
          Show me how
        </button>
        <button type="button" className="gcw-btn gcw-btn-secondary gcw-btn-big" onClick={onHaveOne}>
          I already have a backup
        </button>
      </div>
    </>
  )
}

export function BackupStep({
  steps,
  step,
  computer,
  onComputer,
  dropCard,
}: {
  steps: Step[]
  // Counted from 1.
  step: number
  computer: Computer
  onComputer: (computer: Computer) => void
  // Takes the picture's place on the last step.
  dropCard: ReactNode
}) {
  const [asked, setAsked] = useState<string | null>(null)
  const { title, lines, picture, help = [] } = steps[step - 1]
  const answer = help.find((item) => item.ask === asked)
  return (
    <div className="gcw-guide">
      <div className="gcw-guide-head" aria-live="polite">
        <p>
          Step {step} of {steps.length}
        </p>
        <h2>{title}</h2>
      </div>
      <div className={`gcw-guide-body ${answer && picture ? 'is-alone' : ''}`}>
        <div className="gcw-guide-words">
          <ol className={answer ? 'is-plain' : undefined}>
            {(answer?.lines ?? lines).map((line) => (
              <Instruction key={line.say} line={line} computer={computer} />
            ))}
          </ol>
          <div className="gcw-guide-links">
            {answer ? (
              <button type="button" className="gcw-link" onClick={() => setAsked(null)}>
                Back to the step
              </button>
            ) : (
              <>
                {help.map((item) => (
                  <button
                    key={item.ask}
                    type="button"
                    className="gcw-link"
                    onClick={() => setAsked(item.ask)}
                  >
                    {item.ask}
                  </button>
                ))}
                {step === 1 && (
                  <button
                    type="button"
                    className="gcw-link"
                    onClick={() => onComputer(computer === 'mac' ? 'windows' : 'mac')}
                  >
                    {computer === 'mac' ? 'I’m on Windows' : 'I’m on a Mac'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {picture ? !answer && <BackupPicture name={picture} computer={computer} /> : dropCard}
      </div>
    </div>
  )
}
