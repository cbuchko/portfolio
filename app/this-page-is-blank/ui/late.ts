import { createElement, useSyncExternalStore, type ComponentType } from 'react'

/** How long to leave it before trying again, if the internet's gone. */
const AGAIN = 4000

/**
 * A piece of the game that isn't fetched until the page is up and somebody's playing. Nobody needs a
 * planet to press a button, so nobody should have to wait for one.
 */
const late = <M extends object>(fetch: () => Promise<M>) => {
  let got: M | null = null
  let coming: Promise<void> | null = null
  const waiting = new Set<() => void>()
  const now = () => got
  const wait = (tell: () => void) => {
    waiting.add(tell)
    void load()
    return () => void waiting.delete(tell)
  }
  const load = () =>
    (coming ??= fetch().then(
      (all) => {
        got = all
        for (const tell of waiting) tell()
      },
      () => {
        setTimeout(() => {
          coming = null
          if (waiting.size) void load()
        }, AGAIN)
      }
    ))
  /** One of the things in it, to be used like any other. It isn't there until it's there. */
  const part = <P extends object>(pick: (all: M) => ComponentType<P>) => {
    const Part = (props: P) => {
      const all = useSyncExternalStore(wait, now, now)
      return all && createElement(pick(all), props)
    }
    return Part
  }
  return { now, load, part }
}

export const pages = late(() => import('./Pages'))
export const end = late(() => import('./end'))
export const scene = late(() => import('../fx/scene/world'))

const ALL = [pages, end, scene]
const quietly = (then: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(then, { timeout: 4000 }) : setTimeout(then)

/** Brings the rest of it in, one thing at a time, whenever there's nothing much on. */
export const fetchTheRest = () => {
  let stopped = false
  const next = (at: number) => {
    if (!stopped && at < ALL.length) quietly(() => void ALL[at].load().then(() => next(at + 1)))
  }
  const timer = setTimeout(next, 2500, 0)
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/** For somebody who's coming back to it. All of what they had should be there when it's drawn. */
export const fetchItAll = () =>
  Promise.race([
    Promise.all(ALL.map((one) => one.load())),
    new Promise((done) => setTimeout(done, 5000)),
  ])
export const isHere = () => ALL.every((one) => one.now())
