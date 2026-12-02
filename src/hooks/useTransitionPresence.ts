import { useEffect, useState } from 'react'

type TransitionPhase = 'entering' | 'open' | 'closing'

export function getMotionDuration(variable: string, fallback: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0

  const rawValue = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim()
  const value = Number.parseFloat(rawValue)

  if (!Number.isFinite(value)) return fallback
  return rawValue.endsWith('ms') ? value : value * 1000
}

export function useTransitionPresence(
  open: boolean,
  closeDurationVariable: string,
  fallbackCloseDuration: number,
) {
  const [present, setPresent] = useState(open)
  const [phase, setPhase] = useState<TransitionPhase>(
    open ? 'entering' : 'closing',
  )

  useEffect(() => {
    let frame = 0
    let timer = 0

    if (open) {
      setPresent(true)
      setPhase('entering')
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => setPhase('open'))
      })
    } else if (present) {
      setPhase('closing')
      timer = window.setTimeout(
        () => setPresent(false),
        getMotionDuration(closeDurationVariable, fallbackCloseDuration),
      )
    }

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [closeDurationVariable, fallbackCloseDuration, open, present])

  return { phase, present }
}
