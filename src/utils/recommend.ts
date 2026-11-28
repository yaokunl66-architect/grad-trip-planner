import type { Dest, Member } from '../types'
import { bestWindow, type Window } from './overlap'
import { mmdd } from './date'

export interface Scored {
  dest: Dest; score: number; votes: number; voteScore: number; budgetScore: number; timeScore: number
  window: Window | null; reasons: string[]
}
/** 综合得分 = 得票 40% + 预算匹配 30% + 时间可行性 30% */
export function scoreDests(members: Member[], votes: Record<string, string[]>, dests: Dest[], days: string[]): Scored[] {
  const n = Math.max(members.length, 1)
  const maxVotes = Math.max(1, ...dests.map(d => Object.values(votes).filter(v => v.includes(d.id)).length))
  return dests.map(dest => {
    const v = Object.values(votes).filter(x => x.includes(dest.id)).length
    const okBudget = members.filter(m => m.budgetMax >= dest.costPerPerson)
    const window = bestWindow(members, days, dest.days)
    const okTime = window?.ids.length ?? 0
    const voteScore = v / maxVotes, budgetScore = okBudget.length / n, timeScore = okTime / n
    const score = 0.4 * voteScore + 0.3 * budgetScore + 0.3 * timeScore
    const reasons = [`${v}/${n} 人投票支持`]
    const over = members.filter(m => m.budgetMax < dest.costPerPerson).map(m => m.name)
    reasons.push(over.length ? `人均约 ¥${dest.costPerPerson}，${okBudget.length}/${n} 人预算可接受（${over.join('、')}偏紧）` : `人均约 ¥${dest.costPerPerson}，全员预算可接受`)
    if (window) {
      const miss = members.filter(m => !window.ids.includes(m.id)).map(m => m.name)
      reasons.push(`${dest.days} 天最佳档期 ${mmdd(window.start)}–${mmdd(window.end)}，${okTime}/${n} 人全程可去${miss.length ? `（${miss.join('、')}缺席）` : ''}`)
    }
    return { dest, score, votes: v, voteScore, budgetScore, timeScore, window, reasons }
  }).sort((a, b) => b.score - a.score)
}
