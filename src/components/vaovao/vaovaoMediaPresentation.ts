export function mediaSize(value: number | string) {
  const bytes = Number(value)
  return bytes >= 1000000 ? `${(bytes / 1000000).toFixed(1)} Mo` : `${Math.max(1, Math.ceil(bytes / 1000))} Ko`
}

