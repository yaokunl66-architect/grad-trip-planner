import type { State } from '../types'
import { balances, settle } from './settle'

export type TabId = 'team' | 'align' | 'trip' | 'money' | 'about'
export interface Step { key: string; title: string; done: boolean; detail: string; tab: TabId; action: string }

/** 旅行团生命周期：组队 → 投票 → 定案 → 确认 → 行程 → 结算。纯函数，便于测试与指标复用。 */
export function steps(s: State): Step[] {
  const n = s.members.length
  const voted = s.members.filter(m => (s.votes[m.id] ?? []).length > 0).length
  const confirmed = s.members.filter(m => m.confirmed).length
  const realExpenses = s.expenses.filter(e => e.kind !== 'transfer')
  const pending = settle(balances(s.members, s.expenses)).length
  const transfersDone = s.expenses.filter(e => e.kind === 'transfer').length
  return [
    { key: 'join', title: '组队', done: n >= 3, detail: `${n}/${s.trip.maxMembers} 人`, tab: 'team', action: '复制邀请发到群里' },
    { key: 'vote', title: '投票', done: n > 0 && voted / n >= 0.7, detail: `${voted}/${n} 已投`, tab: 'align', action: '提醒未投票的同学' },
    { key: 'lock', title: '定案', done: !!s.locked, detail: s.locked ? '已定案' : '待团长确认', tab: 'align', action: '团长确认目的地与日期' },
    { key: 'rsvp', title: '确认参加', done: !!s.locked && n > 0 && confirmed === n, detail: `${confirmed}/${n} 确认`, tab: 'team', action: '提醒未确认的同学' },
    { key: 'trip', title: '行程', done: !!s.locked && s.items.length > 0, detail: `${s.items.length} 项`, tab: 'trip', action: '完善每日行程' },
    { key: 'settle', title: '结算', done: realExpenses.length > 0 && pending === 0, detail: realExpenses.length ? (pending ? `待转 ${pending} 笔${transfersDone ? ` · 已转 ${transfersDone}` : ''}` : '已结清') : '未记账', tab: 'money', action: '按清单转账并标记' },
  ]
}

/** 团级漏斗，对应 PRD 指标树 */
export function funnel(s: State) {
  const n = s.members.length || 1
  return {
    members: s.members.length,
    voteRate: s.members.filter(m => (s.votes[m.id] ?? []).length > 0).length / n,
    locked: !!s.locked,
    confirmRate: s.members.filter(m => m.confirmed).length / n,
    settled: s.expenses.some(e => e.kind !== 'transfer') && settle(balances(s.members, s.expenses)).length === 0,
    isTripMade: !!s.locked && s.members.filter(m => m.confirmed).length >= 3,
  }
}
