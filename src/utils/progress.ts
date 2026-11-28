import type { State } from '../types'
import { balances, settle } from './settle'
import { isSpend } from './pool'

export type Page = 'home' | 'dest' | 'trip' | 'ledger' | 'board' | 'team' | 'about'
export interface Step { key: string; title: string; done: boolean; detail: string; page: Page; action: string }

/** 成团生命周期：组队 → 投票 → 定案 → 确认 → 准备 → 结算 */
export function steps(s: State): Step[] {
  const n = s.members.length
  const voted = s.members.filter(m => (s.votes[m.id] ?? []).length > 0).length
  const confirmed = s.members.filter(m => m.confirmed).length
  const real = s.expenses.filter(isSpend)
  const pending = settle(balances(s.members, s.expenses)).length
  const tDone = s.tasks.filter(t => t.done).length
  return [
    { key: 'join', title: '组队', done: n >= 3, detail: `${n}/${s.trip.maxMembers} 人`, page: 'team', action: '邀请同学加入' },
    { key: 'vote', title: '投票', done: n > 0 && voted / n >= 0.7, detail: `${voted}/${n} 已投`, page: 'dest', action: '提醒未投票的同学' },
    { key: 'lock', title: '定案', done: !!s.locked, detail: s.locked ? '已定案' : '待团长', page: 'dest', action: '团长确认目的地和日期' },
    { key: 'rsvp', title: '确认', done: !!s.locked && confirmed === n, detail: `${confirmed}/${n} 确认`, page: 'team', action: '提醒未确认的同学' },
    { key: 'prep', title: '准备', done: s.tasks.length > 0 && tDone === s.tasks.length, detail: `${tDone}/${s.tasks.length} 完成`, page: 'trip', action: '分配并完成行前准备' },
    { key: 'settle', title: '结算', done: real.length > 0 && pending === 0, detail: real.length ? (pending ? `待转 ${pending} 笔` : '已结清') : '未记账', page: 'ledger', action: '按清单转账' },
  ]
}

export function funnel(s: State) {
  const n = s.members.length || 1
  const confirmed = s.members.filter(m => m.confirmed).length
  return {
    members: s.members.length,
    voteRate: s.members.filter(m => (s.votes[m.id] ?? []).length > 0).length / n,
    locked: !!s.locked, confirmRate: confirmed / n,
    taskRate: s.tasks.length ? s.tasks.filter(t => t.done).length / s.tasks.length : 0,
    isTripMade: !!s.locked && confirmed >= 3,
  }
}

export interface Todo { id: string; title: string; desc?: string; page: Page; kind: 'vote' | 'rsvp' | 'task' | 'claim' | 'pay' | 'lock' | 'remind' | 'deposit'; ref?: string }
/** 当前身份的待办：首页第一屏 */
export function todos(s: State): Todo[] {
  const me = s.members.find(m => m.id === s.currentId)
  if (!me) return []
  const out: Todo[] = []
  if (!(s.votes[me.id] ?? []).length && !s.locked) out.push({ id: 'vote', title: '为目的地投票', desc: '每人 2 票，系统会结合预算和档期推荐', page: 'dest', kind: 'vote' })
  if (s.locked && !me.confirmed) out.push({ id: 'rsvp', title: '确认是否参加', desc: '团长已定案，确认后大家才好订房', page: 'home', kind: 'rsvp' })
  if (me.role === 'leader' && !s.locked) out.push({ id: 'lock', title: '定案目的地与日期', desc: '查看推荐理由后一键定案', page: 'dest', kind: 'lock' })
  s.tasks.filter(t => t.assigneeId === me.id && !t.done).forEach(t => out.push({ id: 'task-' + t.id, title: t.title, desc: t.due ? `截止 ${t.due.slice(5).replace('-', '/')}` : '分配给你的准备任务', page: 'trip', kind: 'task', ref: t.id }))
  const unclaimed = s.tasks.filter(t => !t.assigneeId && !t.done).length
  if (unclaimed) out.push({ id: 'claim', title: `认领准备任务`, desc: `还有 ${unclaimed} 项没人负责`, page: 'trip', kind: 'claim' })
  if (s.pool?.enabled) {
    const paid = s.expenses.filter(e => e.kind === 'deposit' && !e.voided && e.payerId === me.id).reduce((a, e) => a + e.amount, 0)
    const keeper = s.members.find(m => m.id === s.pool!.keeperId)?.name
    if (paid < s.pool.perPerson) out.push({ id: 'deposit', title: `交资金池 ¥${s.pool.perPerson - paid}`, desc: `转给保管人 ${keeper}，统一支付吃饭门票`, page: 'ledger', kind: 'deposit' })
  }
  settle(balances(s.members, s.expenses)).filter(t => t.from === me.id).forEach(t => {
    const to = s.members.find(m => m.id === t.to)?.name
    out.push({ id: 'pay-' + t.to, title: `转给 ${to} ¥${t.amount}`, desc: '按最简结算清单', page: 'ledger', kind: 'pay' })
  })
  if (me.role === 'leader') {
    const pend = s.locked ? s.members.filter(m => !m.confirmed) : s.members.filter(m => !(s.votes[m.id] ?? []).length)
    if (pend.length) out.push({ id: 'remind', title: s.locked ? `提醒 ${pend.length} 人确认参加` : `提醒 ${pend.length} 人投票`, desc: pend.map(m => m.name).join('、'), page: 'home', kind: 'remind' })
  }
  return out
}
