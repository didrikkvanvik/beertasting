const oneDecimal = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Formats a number with one decimal using Norwegian conventions, e.g. 4,3. */
export const formatScore = (value: number): string => oneDecimal.format(value)

/** Formats alcohol by volume, e.g. "6,5 %". */
export const formatAbv = (abv: number | null): string | null =>
  abv === null ? null : `${oneDecimal.format(abv)} %`

/** Joins names Norwegian style: "Kari", "Kari og Ola", "Kari, Ola og Per". */
export const joinNames = (names: readonly string[]): string => {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}`
}

/** Short subtitle for a beer: brewery · style · abv. */
export const beerMeta = (beer: { brewery: string | null; style: string | null; abv: number | null }): string =>
  [beer.brewery, beer.style, formatAbv(beer.abv)].filter(Boolean).join(' · ')
