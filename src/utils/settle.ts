import type { Expense, Member, Transfer } from '../types'

export interface Balance { id: string; paid: number; owed: number; diff: number }
const cents = (n: number) => Math.round(n * 100)

/** 每人 已付 / 应付 / 差额（单位：分，避免浮点误差；除不尽的零头依次分给前几位参与者） */
export function balances(members: Member[], expenses: Expense[]): Balance[] {
  const paid: Record<string, number> = {}, owed: Record<string, number> = {}
  members.forEach(m => { paid[m.id] = 0; owed[m.id] = 0 })
  for (const e of expenses) {
    if (e.voided) continue
    const ps = e.participants.filter(p => p in owed)
    if (!ps.length) continue
    const total = cents(e.amount), base = Math.floor(total / ps.length), rem = total - base * ps.length
    if (e.payerId in paid) paid[e.payerId] += total
    ps.forEach((p, i) => { owed[p] += base + (i < rem ? 1 : 0) })
  }
  return members.map(m => ({ id: m.id, paid: paid[m.id] / 100, owed: owed[m.id] / 100, diff: (paid[m.id] - owed[m.id]) / 100 }))
}

/** 最少转账：贪心，每次让最大债务人还给最大债权人，每笔至少清零一人 */
export function settle(bals: Balance[]): Transfer[] {
  const cr = bals.filter(b => cents(b.diff) > 0).map(b => ({ id: b.id, v: cents(b.diff) }))
  const db = bals.filter(b => cents(b.diff) < 0).map(b => ({ id: b.id, v: -cents(b.diff) }))
  const out: Transfer[] = []
  for (;;) {
    cr.sort((a, b) => b.v - a.v); db.sort((a, b) => b.v - a.v)
    if (!cr.length || !db.length || !cr[0].v || !db[0].v) break
    const t = Math.min(cr[0].v, db[0].v)
    out.push({ from: db[0].id, to: cr[0].id, amount: t / 100 })
    cr[0].v -= t; db[0].v -= t
  }
  return out
}
