// Decimal arithmetic shared by TETIKASA only. SQL quantities have scale 3,
// unit prices scale 2; their products retain all five decimals (no rounding).
export const QUANTITY_SCALE = 3
export const PRICE_SCALE = 2
const TOTAL_SCALE = QUANTITY_SCALE + PRICE_SCALE

export function isDecimalWithin(value: string, precision: number, scale: number, positive: boolean) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!match) return false
  const integer = match[1].replace(/^0+/, '') || '0'
  const fraction = match[2] ?? ''
  return integer.length <= precision - scale && fraction.length <= scale
    && (!positive || /[1-9]/.test(integer + fraction))
}

export function decimalToScaled(value: string, scale: number): bigint | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!match || (match[2]?.length ?? 0) > scale) return null
  return BigInt(match[1]) * 10n ** BigInt(scale) + BigInt((match[2] ?? '').padEnd(scale, '0') || '0')
}

export function calculateLineTotal(quantity: string, unitPrice: string): bigint | null {
  if (!isDecimalWithin(quantity, 12, QUANTITY_SCALE, true)
    || !isDecimalWithin(unitPrice, 18, PRICE_SCALE, false)) return null
  return decimalToScaled(quantity, QUANTITY_SCALE)! * decimalToScaled(unitPrice, PRICE_SCALE)!
}

export function calculateBudgetTotal(rows: Array<{ quantite: string; prix_unitaire_estime: string }>): bigint | null {
  return rows.reduce<bigint | null>((total, row) => {
    const line = calculateLineTotal(row.quantite, row.prix_unitaire_estime)
    return total === null || line === null ? null : total + line
  }, 0n)
}

function formatScaled(value: bigint | null, scale: number) {
  if (value === null) return '—'
  const divisor = 10n ** BigInt(scale)
  const whole = (value / divisor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  const fraction = (value % divisor).toString().padStart(scale, '0').replace(/0+$/, '')
  return `${whole}${fraction ? `,${fraction}` : ''}`
}

export function formatBudgetTotal(value: bigint | null, currency = 'MGA') {
  return value === null ? '—' : `${formatScaled(value, TOTAL_SCALE)} ${currency === 'MGA' ? 'Ar' : currency}`
}

export function formatBudgetAmount(value: string, currency = 'MGA') {
  return formatBudgetTotal(decimalToScaled(value, TOTAL_SCALE), currency)
}

export function formatBudgetQuantity(value: string) {
  return formatScaled(decimalToScaled(value, QUANTITY_SCALE), QUANTITY_SCALE)
}
