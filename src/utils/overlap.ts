import type { Member } from '../types'
import { dayRange } from './date'

export const availableOn = (m: Member, day: string) => m.ranges.some(([a, b]) => day >= a && day <= b)

/** 全体成员可出行日期跨度 */
export function span(members: Member[]): string[] {
  const all = members.flatMap(m => m.ranges.flat()).sort()
  return all.length ? dayRange(all[0], all[all.length - 1]) : []
}

/** 每天可出行成员 id */
export function heat(members: Member[], days: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const d of days) out[d] = members.filter(m => availableOn(m, d)).map(m => m.id)
  return out
}

export interface Window { start: string; end: string; ids: string[] }
/** 长度为 len 天的连续窗口中，"全程都能去"的人数最多者（并列取最早） */
export function bestWindow(members: Member[], days: string[], len: number): Window | null {
  let best: Window | null = null
  for (let i = 0; i + len <= days.length; i++) {
    const w = days.slice(i, i + len)
    const ids = members.filter(m => w.every(d => availableOn(m, d))).map(m => m.id)
    if (!best || ids.length > best.ids.length) best = { start: w[0], end: w[len - 1], ids }
  }
  return best
}

export interface BudgetResult { lo: number; hi: number; inIds: string[]; outIds: string[]; full: boolean }
/** 预算交集：能覆盖最多人的区间；若全员有交集 full=true */
export function budgetOverlap(members: Member[]): BudgetResult {
  if (!members.length) return { lo: 0, hi: 0, inIds: [], outIds: [], full: true }
  let bestP = members[0].budgetMin, bestN = -1
  for (const p of [...new Set(members.map(m => m.budgetMin))].sort((a, b) => a - b)) {
    const n = members.filter(m => m.budgetMin <= p && p <= m.budgetMax).length
    if (n > bestN) { bestN = n; bestP = p }
  }
  const cov = members.filter(m => m.budgetMin <= bestP && bestP <= m.budgetMax)
  return {
    lo: Math.max(...cov.map(m => m.budgetMin)), hi: Math.min(...cov.map(m => m.budgetMax)),
    inIds: cov.map(m => m.id), outIds: members.filter(m => !cov.includes(m)).map(m => m.id),
    full: cov.length === members.length,
  }
}
