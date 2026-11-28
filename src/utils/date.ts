const DAY = 864e5
const toMs = (s: string) => Date.parse(s + 'T00:00:00Z')
export const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export const addDays = (s: string, n: number) => iso(toMs(s) + n * DAY)
export const diffDays = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY)
export const weekday = (s: string) => new Date(toMs(s)).getUTCDay()
export const mmdd = (s: string) => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`
export function dayRange(a: string, b: string): string[] {
  const out: string[] = []
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d)
  return out
}
