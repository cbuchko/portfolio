import type { ReactNode } from 'react'

/** A picture for each of the things you can keep buying, so they can be told apart at a glance. */
const DRAWN: Record<string, ReactNode> = {
  photo: (
    <>
      <path d="M4 8h4l2-3h4l2 3h4v11H4z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  answer: (
    <>
      <path d="M4 4h16v12h-8l-5 4v-4H4z" />
      <path d="M9.6 8.4c.3-2.4 4.8-2.2 4.6.2-.1 1.4-2.2 1.4-2.2 2.8M12 13.4v.2" />
    </>
  ),
  place: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c5 5 5 12 0 17c-5-5-5-12 0-17" />
    </>
  ),
  film: (
    <>
      <path d="M4 10h16v10H4zM4 10l1-4 15-2 .4 3.4z" />
      <path d="M9 5.4l1.6 3.8M14.4 4.7L16 8.4" />
    </>
  ),
  admail: <path d="M3.5 6h17v12h-17zM3.5 6.5l8.5 7 8.5-7" />,
  adsize: (
    <>
      <path d="M12 3.5h8.5v8.500L11.5 21 3 12.500z" />
      <circle cx="16.2" cy="7.8" r="1.3" />
    </>
  ),
  billboard: <path d="M3.5 5h17v9h-17zM8 14v6M16 14v6M7 9.500h10" />,
  secondline: (
    <path d="M6 4l3-.5 2 5-2.2 1.700c1 2.2 2.8 4 5 5L15.5 13l5 2-.5 3c-.3 1.5-1.5 2.2-3 2C10 19 5 14 4 7c-.2-1.5.5-2.7 2-3z" />
  ),
  tinker: (
    <path d="M14 7.500a4.5 4.5 0 0 1 6-3l-2.8 2.8 1.5 1.500L21.5 6a4.5 4.5 0 0 1-6 6L8 19.500a2.2 2.2 0 0 1-3.5-3.300z" />
  ),
  statue: (
    <>
      <circle cx="12" cy="5.5" r="2.5" />
      <path d="M9 16l-1-5c0-3.5 8-3.5 8 0l-1 5zM6 20.500h12M7.5 16h9v4.5" />
    </>
  ),
  well: <path d="M12 3.500c3.5 4.7 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.3 6-11z" />,
}

export const Icon = ({ id }: { id: string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden>
    {DRAWN[id]}
  </svg>
)
