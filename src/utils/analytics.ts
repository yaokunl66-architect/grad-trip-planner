import type { State } from '../types'
import { dest, city } from '../data/destinations'
import { totals } from './planner'
import { isSpend } from './pool'
import { estimateTransport, pickTransport } from './pricing'
import type { Cat } from '../data/catalog'
import { poi } from '../data/destinations'
import { addDays, mmdd, weekday } from './date'
import { SERIES, type GanttBar } from '../components/charts'

/** 记账类别 → 拼图类别 */
export const EXP_TO_CAT: Record<string, Cat> = { 住宿: 'stay', 餐饮: 'food', 门票: 'sight', 娱乐: 'night', 交通: 'move' }
export const CAT_LABEL: Record<Cat, string> = { stay: '住宿', food: '餐饮', sight: '门票', night: '娱乐', move: '交通' }
const ORDER: Cat[] = ['stay', 'food', 'sight', 'night', 'move']

/** 全团 计划 vs 实际（按类别） */
export function planVsActual(s: State) {
  const d = dest(s.destId), n = s.members.length
  const plan = s.plan?.destId === d.id ? totals(d, s.plan.slots) : null
  const spend = s.expenses.filter(isSpend)
  const groups = ORDER.map(c => ({ label: CAT_LABEL[c], values: [(plan?.byCat[c] ?? 0) * n, spend.filter(e => EXP_TO_CAT[e.category] === c).reduce((a, e) => a + e.amount, 0)] }))
  const other = spend.filter(e => !EXP_TO_CAT[e.category]).reduce((a, e) => a + e.amount, 0)
  if (other > 0) groups.push({ label: '其他', values: [0, other] })
  return groups
}

/** 累计支出：行前 → D1..Dn；实际线画到最后一笔有记录的那天 */
export function cumulative(s: State) {
  const d = dest(s.destId), n = s.members.length
  const plan = s.plan?.destId === d.id ? totals(d, s.plan.slots) : null
  const labels = ['行前', ...Array.from({ length: d.days }, (_, i) => `D${i + 1}`)]
  const spend = s.expenses.filter(isSpend)
  const byIdx = labels.map((_, i) => spend.filter(e => (e.day ?? -1) + 1 === i).reduce((a, e) => a + e.amount, 0))
  const lastIdx = Math.max(0, ...spend.map(e => (e.day ?? -1) + 1))
  let acc = 0
  const actual = byIdx.map((v, i) => { acc += v; return i <= lastIdx ? acc : null })
  let pacc = 0
  const planned = labels.map((_, i) => { if (i > 0 && plan) pacc += plan.perDay[i - 1] * n; return pacc })
  // 团队现场预算上限 = Σ(每人预算上限 − 各自往返交通)
  const budget = s.members.reduce((a, m) => { const t = pickTransport(estimateTransport(city(m.originId), city(d.cityId), s.startDate)); return a + Math.max(0, m.budgetMax - (t ? t.price * 2 : 0)) }, 0)
  return { labels, actual, planned, budget }
}

export function roundTrips(s: State) {
  const d = dest(s.destId)
  return s.members.map(m => { const t = pickTransport(estimateTransport(city(m.originId), city(d.cityId), s.startDate)); return { id: m.id, city: city(m.originId).name, cost: t ? t.price * 2 : 0, mode: t?.label.split(' ')[0] ?? '本地' } })
}

/** 行程甘特：每天一行，按时刻排布；时长取景点建议游玩时长，餐饮 1.5h、夜游 2h，且不与下一项重叠 */
const WD = ['日', '一', '二', '三', '四', '五', '六']
export const KIND_COLOR = { sight: SERIES[2], food: SERIES[1], night: SERIES[3], other: SERIES[0] }
export function ganttRows(s: State) {
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const nDays = Math.max(1, ...s.items.map(i => i.day + 1))
  const toH = (t: string) => +t.slice(0, 2) + +t.slice(3, 5) / 60
  return Array.from({ length: nDays }, (_, day) => {
    const xs = s.items.filter(i => i.day === day).sort((a, b) => a.time.localeCompare(b.time))
    const bars: GanttBar[] = xs.map((it, i) => {
      const p = it.poiId ? poi(d, it.poiId) : undefined
      const food = /饭|餐|火锅|小吃|夜宵|美食|串/.test(it.activity + it.place) || p?.kind === 'food'
      const night = !food && (p?.kind === 'night' || /夜|酒|演出/.test(it.activity))
      const kind = food ? 'food' : night ? 'night' : p ? 'sight' : 'other'
      const dur = food ? 1.5 : night ? 2 : p?.hours ?? 2
      const s0 = toH(it.time)
      const next = xs[i + 1] ? toH(xs[i + 1].time) : 24
      return { start: s0, end: Math.max(s0 + 0.5, Math.min(s0 + dur, next - 0.1, 24)), label: it.place, color: KIND_COLOR[kind], detail: `${it.activity}${it.cost ? ` · ¥${it.cost}` : ''}` }
    })
    const date = addDays(start, day)
    return { label: `Day ${day + 1}`, sub: `${mmdd(date)} 周${WD[weekday(date)]}`, bars }
  })
}
