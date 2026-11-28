import type { Expense, State } from '../types'
import { dest } from '../data/destinations'
import { totals } from './planner'

export const r2 = (n: number) => Math.round(n * 100) / 100
export const isSpend = (e: Expense) => (!e.kind || e.kind === 'expense') && !e.voided
export const live = (s: State) => s.expenses.filter(e => !e.voided)
const sum = (xs: Expense[]) => xs.reduce((a, e) => a + e.amount, 0)
const asc = (a: Expense, b: Expense) => (a.ts ?? 0) - (b.ts ?? 0)

/** 每人账目：个人垫付 / 已交资金池 / 代管池款 / 应摊 */
export function ledgerRows(s: State) {
  const L = live(s), spend = L.filter(isSpend)
  const held = holders(s)
  return s.members.map(m => {
    let owed = 0
    spend.forEach(e => { if (e.participants.includes(m.id)) owed += e.amount / e.participants.length })
    return {
      id: m.id,
      personal: r2(sum(spend.filter(e => e.payerId === m.id && !e.fromPool))),
      deposited: r2(sum(L.filter(e => e.kind === 'deposit' && e.payerId === m.id))),
      holding: r2(held[m.id] ?? 0),
      owed: r2(owed),
    }
  })
}

/** 资金池的钱现在在谁手里：收到的存入 + 划入 − 划出 − 用池款付出 */
export function holders(s: State): Record<string, number> {
  const h: Record<string, number> = {}
  const add = (id: string, v: number) => { h[id] = r2((h[id] ?? 0) + v) }
  live(s).forEach(e => {
    if (e.kind === 'deposit') add(e.participants[0], e.amount)
    else if (e.kind === 'handover') { add(e.payerId, -e.amount); add(e.participants[0], e.amount) }
    else if (isSpend(e) && e.fromPool) add(e.payerId, -e.amount)
  })
  return h
}

/** 资金池状态与预测（预测口径：剩余计划开销 = 拼图人均 × 人数 − 已发生消费，假设全部从池里付） */
export function poolStats(s: State) {
  const p = s.pool
  if (!p?.enabled) return null
  const n = s.members.length, L = live(s)
  const deposits = L.filter(e => e.kind === 'deposit')
  const deposited = sum(deposits)
  const poolSpends = L.filter(e => isSpend(e) && e.fromPool)
  const spentFromPool = sum(poolSpends)
  const balance = r2(deposited - spentFromPool)
  const target = p.perPerson * n
  const byMember = s.members.map(m => ({ id: m.id, paid: sum(deposits.filter(e => e.payerId === m.id)) }))
  const unpaid = byMember.filter(x => x.paid < p.perPerson).map(x => ({ ...x, lack: p.perPerson - x.paid }))
  const d = dest(s.destId)
  const planTeam = s.plan?.destId === d.id ? totals(d, s.plan.slots).total * n : 0
  const actual = sum(L.filter(isSpend))
  const remainingNeed = Math.max(0, planTeam - actual)
  const projected = r2(target - spentFromPool - remainingNeed)
  const perHead = r2(projected / Math.max(1, n))
  const byCat: Record<string, number> = {}
  poolSpends.forEach(e => { byCat[e.category] = r2((byCat[e.category] ?? 0) + e.amount) })
  return { keeperId: p.keeperId, perPerson: p.perPerson, deposited: r2(deposited), target, spentFromPool: r2(spentFromPool), balance, byMember, unpaid, remainingNeed: r2(remainingNeed), projected, perHead, usedRate: deposited ? spentFromPool / deposited : 0, byCat, holders: holders(s), count: { deposits: deposits.length, spends: poolSpends.length, handovers: L.filter(e => e.kind === 'handover').length } }
}

/** 资金池对账单：按时间顺序，带滚动余额；作废记录保留但不计入余额 */
export function poolStatement(s: State) {
  let bal = 0
  return s.expenses.filter(e => e.kind === 'deposit' || e.kind === 'handover' || ((!e.kind || e.kind === 'expense') && e.fromPool)).sort(asc).map(e => {
    const delta = e.voided ? 0 : e.kind === 'deposit' ? e.amount : e.kind === 'handover' ? 0 : -e.amount
    bal = r2(bal + delta)
    return { e, delta, balance: bal }
  })
}

/** 我的钱去哪了：某成员交的钱，按其在每笔池付消费中的分摊逐笔追踪 */
export function memberTrace(s: State, id: string) {
  const L = live(s)
  const deposited = sum(L.filter(e => e.kind === 'deposit' && e.payerId === id))
  const uses = L.filter(e => isSpend(e) && e.fromPool && e.participants.includes(id)).sort(asc).map(e => ({ e, share: r2(e.amount / e.participants.length) }))
  const used = r2(uses.reduce((a, u) => a + u.share, 0))
  return { deposited: r2(deposited), uses, used, left: r2(deposited - used) }
}

/** 单笔资金链：每一环是谁、多少、为什么 */
export interface Hop { role: string; who?: string; amount?: number; text: string }
export function traceOf(s: State, e: Expense): Hop[] {
  const name = (id?: string) => s.members.find(m => m.id === id)?.name ?? '已退出成员'
  const hops: Hop[] = []
  if (e.kind === 'deposit') {
    hops.push({ role: '出资人', who: name(e.payerId), amount: e.amount, text: '存入公共资金池' })
    hops.push({ role: '收款保管', who: name(e.participants[0]), text: '代管资金池，记入池余额' })
  } else if (e.kind === 'handover') {
    hops.push({ role: '交出', who: name(e.payerId), amount: e.amount, text: '从代管的池款中划出' })
    hops.push({ role: '接收经手', who: name(e.participants[0]), text: e.note || '临时保管，用于后续支付' })
  } else if (e.kind === 'transfer') {
    hops.push({ role: '付款', who: name(e.payerId), amount: e.amount, text: '按最简结算清单转账' })
    hops.push({ role: '收款', who: name(e.participants[0]), text: '结清' })
  } else {
    if (e.fromPool) {
      // 追溯这位经手人手里的池款从哪来：存入 or 划拨
      const src = s.expenses.filter(x => !x.voided && (x.kind === 'deposit' || x.kind === 'handover') && x.participants[0] === e.payerId && (x.ts ?? 0) <= (e.ts ?? Infinity))
      const viaHandover = src.filter(x => x.kind === 'handover')
      hops.push({ role: '资金来源', text: `公共资金池（${s.expenses.filter(x => x.kind === 'deposit' && !x.voided).length} 笔存入）` })
      viaHandover.forEach(h => hops.push({ role: '划拨', who: `${name(h.payerId)} → ${name(h.participants[0])}`, amount: h.amount, text: h.note || '资金池内部划拨' }))
      hops.push({ role: '经手付款', who: name(e.payerId), amount: e.amount, text: '用池款向商家支付' })
    } else {
      hops.push({ role: '垫付', who: name(e.payerId), amount: e.amount, text: '个人先行垫付，结算时报销' })
    }
    hops.push({ role: '用途', text: `${e.category} · ${e.title}${e.note ? `（${e.note}）` : ''}` })
    hops.push({ role: '分摊', text: `${e.participants.length} 人平摊，每人 ¥${r2(e.amount / e.participants.length)}` })
  }
  return hops
}
