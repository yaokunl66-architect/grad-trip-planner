import type { Expense, State } from '../types'
import { dest } from '../data/destinations'
import { totals } from './planner'

export const isSpend = (e: Expense) => !e.kind || e.kind === 'expense'
export const r2 = (n: number) => Math.round(n * 100) / 100

/** 每人账目：个人垫付 / 已交资金池 / 应摊 / 待结（待结由全部流水计算，含交池与转账） */
export function ledgerRows(s: State) {
  const spend = s.expenses.filter(isSpend)
  return s.members.map(m => {
    const personal = spend.filter(e => e.payerId === m.id && !e.fromPool).reduce((a, e) => a + e.amount, 0)
    const deposited = s.expenses.filter(e => e.kind === 'deposit' && e.payerId === m.id).reduce((a, e) => a + e.amount, 0)
    let owed = 0
    spend.forEach(e => { if (e.participants.includes(m.id)) owed += e.amount / e.participants.length })
    return { id: m.id, personal: r2(personal), deposited: r2(deposited), owed: r2(owed) }
  })
}

/**
 * 资金池状态与预测。
 * 预测口径：剩余计划开销 = 拼图方案人均 × 人数 − 已发生消费（不含各自购买的往返大交通），假设全部从池里付。
 */
export function poolStats(s: State) {
  const p = s.pool
  if (!p?.enabled) return null
  const n = s.members.length
  const deposits = s.expenses.filter(e => e.kind === 'deposit')
  const deposited = deposits.reduce((a, e) => a + e.amount, 0)
  const spentFromPool = s.expenses.filter(e => isSpend(e) && e.fromPool).reduce((a, e) => a + e.amount, 0)
  const balance = r2(deposited - spentFromPool)
  const target = p.perPerson * n
  const byMember = s.members.map(m => ({ id: m.id, paid: deposits.filter(e => e.payerId === m.id).reduce((a, e) => a + e.amount, 0) }))
  const unpaid = byMember.filter(x => x.paid < p.perPerson).map(x => ({ ...x, lack: p.perPerson - x.paid }))
  const d = dest(s.destId)
  const planTeam = s.plan?.destId === d.id ? totals(d, s.plan.slots).total * n : 0
  const actual = s.expenses.filter(isSpend).reduce((a, e) => a + e.amount, 0)
  const remainingNeed = Math.max(0, planTeam - actual)
  const projected = r2(target - spentFromPool - remainingNeed)          // 全员交齐后，按计划花完还剩多少
  const perHead = r2(projected / Math.max(1, n))                         // >0 预计每人退，<0 预计每人补
  return { keeperId: p.keeperId, perPerson: p.perPerson, deposited: r2(deposited), target, spentFromPool: r2(spentFromPool), balance, byMember, unpaid, remainingNeed: r2(remainingNeed), projected, perHead, usedRate: deposited ? spentFromPool / deposited : 0 }
}
