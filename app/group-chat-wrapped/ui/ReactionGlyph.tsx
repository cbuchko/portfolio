import { isLaughedTapback, reactionGlyph } from '../stats/reactions'

export function ReactionGlyph({ value }: { value: string }) {
  if (isLaughedTapback(value)) {
    return (
      <span className="gcw-haha" aria-hidden="true">
        <span>HA</span>
        <span>HA</span>
      </span>
    )
  }
  return <>{reactionGlyph(value)}</>
}
