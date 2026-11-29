/**
 * Currency & Money utilities
 * In Gestão Rural, all monetary values are strictly handled as integer cents
 * to eliminate rounding issues (e.g. R$ 70,00 = 7000 cents).
 */

export function formatCentsToBRL(cents: number | undefined | null): string {
  const value = typeof cents === 'number' && !isNaN(cents) ? cents : 0
  const reais = value / 100
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(reais)
}

export function parseBRLInputToCents(val: string | number): number {
  if (typeof val === 'number') {
    return Math.round(val * 100)
  }
  if (!val) return 0
  // Clean currency symbols, spaces, replace comma with dot
  const clean = val.replace(/[^\d.,]/g, '').trim()
  if (!clean) return 0
  // If Brazilian format (e.g. 1.250,50 or 70,00)
  if (clean.includes(',')) {
    const standardized = clean.replace(/\./g, '').replace(',', '.')
    const parsed = parseFloat(standardized)
    return isNaN(parsed) ? 0 : Math.round(parsed * 100)
  }
  const parsed = parseFloat(clean)
  return isNaN(parsed) ? 0 : Math.round(parsed * 100)
}

export function formatDateBR(dateStr?: string): string {
  if (!dateStr) return '-'
  try {
    const parts = dateStr.slice(0, 10).split('-')
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`
    }
    return dateStr
  } catch {
    return dateStr
  }
}

export function getTodayISODate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
