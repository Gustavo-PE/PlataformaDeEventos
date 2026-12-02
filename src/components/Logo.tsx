import { CalendarDays } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <CalendarDays size={21} strokeWidth={2.5} />
      </span>
      {!compact && (
        <span className="brand-name">
          evento<span>+</span>
        </span>
      )}
    </div>
  )
}
