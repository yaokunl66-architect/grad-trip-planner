import type { Dest, Member } from '../types'
import { bestWindow, type Window } from './overlap'
import { costFor } from './pricing'
import { mmdd } from './date'

export interface Scored {
  dest: Dest; score: number; votes: number
  voteScore: number; budgetScore: number; timeScore: number
  costs: Record<string, number>; costMin: number; costMax: number; overBudget: string[]
  window: Window | null; reasons: string[]
}

/** 综合得分 = 得票 40% + 预算匹配 30% + 档期可行 30%。预算按每个人自己的出发城市测算。 */
export function scoreDests(members: Member[], votes: Record<string, string[]>, dests: Dest[], days: string[], start: string): Scored[] {
  const n = Math.max(members.length, 1)
  const voteCount = (id: string) => Object.entries(votes).filter(([mid, v]) => members.some(m => m.id === mid) && v.includes(id)).length
  const maxVotes = Math.max(1, ...dests.map(d => voteCount(d.id)))
  return dests.map(dest => {
    const v = voteCount(dest.id)
    const costs: Record<string, number> = {}
    members.forEach(m => { costs[m.id] = costFor(m, dest, members.length, start).total })
    const fit = members.map(m => costs[m.id] <= m.budgetMax ? 1 : Math.max(0, 1 - (costs[m.id] - m.budgetMax) / m.budgetMax * 2))
    const over = members.filter(m => costs[m.id] > m.budgetMax)
    const window = bestWindow(members, days, dest.days)
    const okTime = window?.ids.length ?? 0
    const voteScore = v / maxVotes, budgetScore = fit.reduce((a, b) => a + b, 0) / n, timeScore = okTime / n
    const vals = Object.values(costs)
    const costMin = vals.length ? Math.min(...vals) : 0, costMax = vals.length ? Math.max(...vals) : 0
    const reasons = [`${v} 人把它投进了前二`]
    reasons.push(over.length ? `按各自出发城市测算人均 ¥${costMin}–${costMax}，${n - over.length}/${n} 人在预算内` : `按各自出发城市测算人均 ¥${costMin}–${costMax}，全员在预算内`)
    if (window) reasons.push(`${dest.days} 天最佳档期 ${mmdd(window.start)}–${mmdd(window.end)}，${okTime}/${n} 人全程可去`)
    return { dest, score: 0.4 * voteScore + 0.3 * budgetScore + 0.3 * timeScore, votes: v, voteScore, budgetScore, timeScore, costs, costMin, costMax, overBudget: over.map(m => m.id), window, reasons }
  }).sort((a, b) => b.score - a.score)
}
