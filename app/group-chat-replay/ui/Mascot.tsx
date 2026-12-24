import { Avatar } from './Avatar'

// The face of the app: a pink message bubble with the plain pair of eyes. Nobody in a chat gets
// this pink, so it is never mistaken for one of them. The favicon is the same drawing.
const MASCOT = { color: '#ff4fa3', eyes: 0 }

export const Mascot = ({ size }: { size?: 'small' }) => (
  <span className="gcw-mascot">
    <Avatar look={MASCOT} size={size} />
  </span>
)
