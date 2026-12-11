export function compactNumber(value: number): string {
  if (value < 1000) return String(value)
  return new Intl.NumberFormat('fr-FR', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

export function fullNumber(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(value)
}

const relative = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' })

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['week', 60 * 60 * 24 * 7],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
]

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return 'date inconnue'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'date inconnue'

  const seconds = (date.getTime() - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size || unit === 'minute') {
      return relative.format(Math.round(seconds / size), unit)
    }
  }
  return 'à l’instant'
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function initials(value: string): string {
  return value.slice(0, 2).toUpperCase()
}
