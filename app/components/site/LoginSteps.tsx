import Image from 'next/image'
import styles from './loginSteps.module.css'

const FISH = ['Clownfish', 'Surgeonfish', 'Angelfish', 'Pufferfish', 'Bass']

const SIDE = '(max-width: 1340px) 26vw, 341px'
const FRONT = '(max-width: 800px) 440px, (max-width: 1340px) 40vw, 534px'

/** The lock from the game's logo, pixel for pixel. */
export const LoginLock = () => (
  <Image
    className={styles.lock}
    src="/thirty-factor-authentication/lock-logo.png"
    alt=""
    width={106}
    height={106}
    unoptimized
  />
)

/** Real windows from Thirty Factor Authentication: it starts out so reasonable. */
export const LoginSteps = () => (
  <div className={styles.steps} aria-hidden>
    <Image src="/home/step-3.webp" alt="" width={800} height={532} sizes={SIDE} />
    <Image src="/home/step-11-tally.webp" alt="" width={816} height={644} sizes={SIDE} />
    <div className={styles.fish}>
      {FISH.map((name) => (
        <Image
          key={name}
          src={`/thirty-factor-authentication/fish/${name}.png`}
          alt=""
          width={48}
          height={48}
          unoptimized
        />
      ))}
    </div>
    <Image src="/home/step-22.webp" alt="" width={1068} height={1072} sizes={FRONT} />
    {/* The same window as the game draws it on a phone, where it is the only one. */}
    <Image src="/home/step-22-phone.webp" alt="" width={840} height={1120} sizes="86vw" />
  </div>
)
