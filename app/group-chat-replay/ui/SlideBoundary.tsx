import { Component, ReactNode } from 'react'

// One slide going wrong takes itself out, and the show goes on without it.
export class SlideBoundary extends Component<
  { children: ReactNode; onBroken?: () => void },
  { broken: boolean }
> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Left out something that could not be shown', error)
    this.props.onBroken?.()
  }

  render() {
    return this.state.broken ? null : this.props.children
  }
}
