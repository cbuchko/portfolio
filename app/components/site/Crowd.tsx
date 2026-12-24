'use client'

import { Avatar } from '../../group-chat-replay/ui/Avatar'
import { defaultLooks } from '../../group-chat-replay/ui/people'
import styles from './art.module.css'

const FRIENDS = Object.values(defaultLooks(['0', '1', '2', '3', '4', '5', '6']))
const MASCOT = { color: '#ff4fa3', eyes: 0 }
const CROWD = [FRIENDS[1], FRIENDS[4], FRIENDS[2], MASCOT, FRIENDS[3], FRIENDS[0], FRIENDS[5]]

/** Group Chat Replay: the whole chat, looking over the edge. */
export const Crowd = () => (
  <div className={styles.crowd} aria-hidden>
    {CROWD.map((look, index) => (
      <Avatar key={index} look={look} />
    ))}
  </div>
)
