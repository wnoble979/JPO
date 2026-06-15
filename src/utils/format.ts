import { format, parseISO, formatDistanceToNow } from 'date-fns'

export function formatGHS(amount: number): string {
  return `GHS ${amount.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy')
  } catch {
    return dateStr
  }
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy, HH:mm')
  } catch {
    return dateStr
  }
}

export function formatRelative(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return dateStr
  }
}

export function maskPhone(phone: string): string {
  // +233244567890 → +233 XX XXX XXXX
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 10) return phone
  const cc = digits.slice(0, 3)
  const masked = `+${cc} XX XXX XXXX`
  return masked
}

export function maskGhanaCard(card: string): string {
  // GHA-19850312-4 → GHA-XXXXX312-4
  if (!card.startsWith('GHA-')) return card
  const parts = card.split('-')
  if (parts.length !== 3) return card
  const last4 = parts[1].slice(-4)
  return `GHA-XXXXX${last4}-${parts[2]}`
}

export function truncateId(id: string, length = 12): string {
  if (id.length <= length) return id
  return `${id.slice(0, length)}...`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function scoreColor(score: number): string {
  if (score >= 80) return 'text-forest-700'
  if (score >= 60) return 'text-gold-600'
  return 'text-red-600'
}

export function countdownLabel(deadlineStr: string): { label: string; urgent: boolean } {
  try {
    const deadline = parseISO(deadlineStr)
    const now = new Date()
    const diffDays = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return { label: 'EXPIRED', urgent: true }
    if (diffDays === 0) return { label: 'Today', urgent: true }
    return { label: `${diffDays} days remaining`, urgent: diffDays < 5 }
  } catch {
    return { label: '—', urgent: false }
  }
}
