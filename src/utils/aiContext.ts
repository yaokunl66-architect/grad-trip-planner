import type { State } from '../types'
import { dest, city } from '../data/destinations'
import { CATS, optionById, type Cat } from '../data/catalog'
import { totals, slotList, sk, slotMeta } from './planner'
import { budgetOverlap } from './overlap'
import { poolStats, isSpend } from './pool'
import { addDays } from './date'

/** 发给 AI 的行程上下文：只含团队层面的信息，不含其他成员的具体预算 */
export function aiContext(s: State): string {
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const me = s.members.find(m => m.id === s.currentId)!
  const b = budgetOverlap(s.members)
  const t = s.plan?.destId === d.id ? totals(d, s.plan.slots) : null
  const pool = poolStats(s)
  const spent = s.expenses.filter(isSpend).reduce((a, e) => a + e.amount, 0)
  const lines = [
    `团名：${s.trip.name}；${s.members.length} 人；团长出发城市 ${city(s.trip.originId).name}`,
    `目的地：${d.name}（${d.province}）${s.locked ? '，已定案' : '，尚未定案（草稿）'}；日期 ${start} 至 ${addDays(start, d.days - 1)}，${d.days} 天`,
    `成员出发城市：${[...new Set(s.members.map(m => city(m.originId).name))].join('、')}`,
    `团队人均预算共同区间约 ¥${b.lo}–${b.hi}（覆盖 ${b.inIds.length}/${s.members.length} 人）；当前提问者「${me.name}」${me.role === 'leader' ? '（团长）' : ''}，从${city(me.originId).name}出发，个人预算 ¥${me.budgetMin}–${me.budgetMax}`,
  ]
  if (t && s.plan) {
    lines.push(`预算拼图方案：人均 ¥${t.total}（不含往返大交通），${(Object.keys(CATS) as Cat[]).map(c => `${CATS[c].name} ¥${t.byCat[c]}`).join('、')}`)
    const days = Array.from({ length: d.days }, (_, day) => `D${day + 1}：` + slotList(d).filter(x => x.day === day && slotMeta(x.key).cat !== 'move').map(x => { const o = optionById(s.plan!.slots[sk(x.day, x.key)]); return o ? `${slotMeta(x.key).label}${o.name}(¥${o.price})` : null }).filter(Boolean).join('，'))
    lines.push('行程拼图：' + days.join('；'))
  }
  lines.push(`已记账消费：${s.expenses.filter(isSpend).length} 笔，合计 ¥${Math.round(spent)}`)
  if (pool) lines.push(`公共资金池：每人 ¥${pool.perPerson}，已交 ¥${pool.deposited}/${pool.target}，余额 ¥${pool.balance}，按计划预计${pool.projected < 0 ? `还差 ¥${Math.round(-pool.projected)}` : `结余 ¥${Math.round(pool.projected)}`}`)
  const todo = s.tasks.filter(x => !x.done).map(x => x.title)
  if (todo.length) lines.push(`未完成的准备事项：${todo.join('、')}`)
  return lines.join('\n')
}
