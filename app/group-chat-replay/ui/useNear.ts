import { RefObject, useEffect, useState } from 'react'

// True while the element is on the slide being looked at, or on one next to it.
// With `once`, it stays true after that.
export const useNear = (ref: RefObject<HTMLElement | null>, once = false) => {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const watcher = new IntersectionObserver(([entry]) => {
      setNear(entry.isIntersecting)
      if (once && entry.isIntersecting) watcher.disconnect()
    }, {
      root: node.closest('.gcw-recap-page'),
      rootMargin: '90% 0px',
    })
    watcher.observe(node)
    return () => watcher.disconnect()
  }, [once, ref])
  return near
}
