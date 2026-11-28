import type { Activity, Expense, Item, Member, State, Task } from '../types'
import { dest, poi } from './destinations'
import { defaultPlan } from '../utils/planner'

export const COLORS = ['#0d9488', '#f59e0b', '#ec4899', '#6366f1', '#10b981', '#f97316', '#3b82f6', '#e11d48', '#14b8a6', '#a855f7']

export const DEMO_MEMBERS: Member[] = [
  { id: 'm1', name: '林晓', role: 'leader', budgetMin: 2500, budgetMax: 3800, ranges: [['2027-06-20', '2027-07-03']], color: COLORS[0], originId: 'shanghai' },
  { id: 'm2', name: '陈宇', role: 'member', budgetMin: 3000, budgetMax: 5000, ranges: [['2027-06-22', '2027-07-05']], color: COLORS[1], originId: 'shanghai' },
  { id: 'm3', name: '王欣怡', role: 'member', budgetMin: 2000, budgetMax: 3000, ranges: [['2027-06-18', '2027-06-28']], color: COLORS[2], originId: 'shanghai' },
  { id: 'm4', name: '张浩', role: 'member', budgetMin: 3500, budgetMax: 6000, ranges: [['2027-06-25', '2027-07-05']], color: COLORS[3], originId: 'beijing' },
  { id: 'm5', name: '刘梦', role: 'member', budgetMin: 2500, budgetMax: 3600, ranges: [['2027-06-20', '2027-06-29']], color: COLORS[4], originId: 'shanghai' },
  { id: 'm6', name: '赵一鸣', role: 'member', budgetMin: 1800, budgetMax: 3000, ranges: [['2027-06-24', '2027-07-02']], color: COLORS[5], originId: 'hangzhou' },
  { id: 'm7', name: '孙悦', role: 'member', budgetMin: 3000, budgetMax: 4500, ranges: [['2027-06-21', '2027-07-04']], color: COLORS[6], originId: 'nanjing' },
  { id: 'm8', name: '周凯', role: 'member', budgetMin: 2800, budgetMax: 4000, ranges: [['2027-06-23', '2027-07-05']], color: COLORS[7], originId: 'shanghai' },
]

const rid = () => Math.random().toString(36).slice(2, 8)
export function makeItems(destId: string): Item[] {
  const d = dest(destId)
  return d.template.map(([day, time, pid, activity, cost]) => {
    const p = poi(d, pid)
    return { id: `${destId}-${rid()}`, day, time, place: p?.name ?? pid, activity, cost, lat: p?.lat, lng: p?.lng, poiId: pid }
  })
}

export const DEFAULT_TASKS = (leaderId: string): Task[] => [
  { id: 't-' + rid(), title: '预订住宿', assigneeId: leaderId, done: false },
  { id: 't-' + rid(), title: '各自购买往返车票 / 机票', assigneeId: null, done: false },
  { id: 't-' + rid(), title: '预约需要实名的景点门票', assigneeId: null, done: false },
  { id: 't-' + rid(), title: '收取公共经费', assigneeId: null, done: false },
  { id: 't-' + rid(), title: '购买旅行意外险', assigneeId: null, done: false },
]

const all = DEMO_MEMBERS.map(m => m.id)
const H = 3600e3
export const START = '2027-06-25'

export function demoState(): State {
  const now = Date.now()
  // 资金池：陈宇保管，每人预存 ¥800（周凯未交）。陈宇把 ¥900 划拨给孙悦对接包车；一笔重复记账已作废
  const deposits: Expense[] = DEMO_MEMBERS.filter(m => m.id !== 'm8').map((m, i) => ({ id: 'd' + (i + 1), title: `${m.name} 存入资金池`, payerId: m.id, amount: 800, category: '资金池', participants: ['m2'], kind: 'deposit' as const, day: -1, ts: now - (100 - i * 2) * H, createdBy: 'm2', note: '行前预存，统一支付吃饭门票' }))
  const expenses: Expense[] = [
    { id: 'e6', title: '路上零食饮料', payerId: 'm8', amount: 128.5, category: '餐饮', participants: ['m8', 'm1', 'm3', 'm5'], kind: 'expense', day: 1, ts: now - 2 * H, createdBy: 'm8', note: '去熊猫基地路上，4 人买的' },
    { id: 'e5', title: '都江堰包车', payerId: 'm7', amount: 880, category: '交通', participants: ['m1', 'm2', 'm4', 'm5', 'm6', 'm7'], kind: 'expense', fromPool: true, day: 2, ts: now - 5 * H, createdBy: 'm7', note: '7 座商务车一日，6 人参加；用陈宇划拨的池款支付' },
    { id: 'h1', title: '划拨包车费用', payerId: 'm2', amount: 900, category: '资金池', participants: ['m7'], kind: 'handover', day: 1, ts: now - 20 * H, createdBy: 'm2', note: '孙悦对接包车司机，预付车费' },
    { id: 'e7', title: '熊猫基地讲解', payerId: 'm2', amount: 480, category: '门票', participants: all, kind: 'expense', fromPool: true, day: 1, ts: now - 24 * H, createdBy: 'm2', note: '2 位讲解员 × 2 小时' },
    { id: 'e4', title: '玉林路小酒馆', payerId: 'm4', amount: 540, category: '娱乐', participants: ['m4', 'm2', 'm5', 'm6', 'm7'], kind: 'expense', day: 0, ts: now - 26 * H, createdBy: 'm4', note: '5 人参加，自愿部分' },
    { id: 'e3', title: '熊猫基地门票', payerId: 'm2', amount: 385, category: '门票', participants: all.filter(i => i !== 'm8'), kind: 'expense', fromPool: true, day: 1, ts: now - 30 * H, createdBy: 'm2', note: '7 张学生票（周凯有年卡）' },
    { id: 'e2x', title: '老火锅接风宴', payerId: 'm2', amount: 960, category: '餐饮', participants: all, kind: 'expense', fromPool: true, day: 0, ts: now - 47 * H, createdBy: 'm5', voided: { by: 'm1', ts: now - 46 * H, reason: '与陈宇记的同一笔重复' } },
    { id: 'e2', title: '老火锅接风宴', payerId: 'm2', amount: 960, category: '餐饮', participants: all, kind: 'expense', fromPool: true, day: 0, ts: now - 48 * H, createdBy: 'm2', note: '8 人包间，小票已发群' },
    { id: 'e1', title: '春熙路整租民宿 3 晚', payerId: 'm1', amount: 3300, category: '住宿', participants: all, kind: 'expense', day: -1, ts: now - 72 * H, createdBy: 'm1', note: '林晓个人先垫付全款' },
    ...deposits,
  ]
  const tasks: Task[] = [
    { id: 't1', title: '预订春熙路整租民宿（3 晚）', assigneeId: 'm1', done: true },
    { id: 't2', title: '熊猫基地门票实名预约', assigneeId: 'm5', done: true },
    { id: 't3', title: '联系都江堰包车（7 座 × 1）', assigneeId: 'm7', done: false, due: '2027-06-20' },
    { id: 't4', title: '收取公共经费 ¥300/人', assigneeId: 'm2', done: false, due: '2027-06-15' },
    { id: 't5', title: '购买旅行意外险', assigneeId: null, done: false, due: '2027-06-22' },
    { id: 't6', title: '火锅店订 8 人包间', assigneeId: null, done: false },
    { id: 't7', title: '提醒大家带学生证和身份证', assigneeId: 'm8', done: false, due: '2027-06-24' },
  ]
  const activity: Activity[] = [
    { id: 'a1', ts: now - 2 * H, actorId: 'm8', kind: 'expense', text: '记了一笔「路上零食饮料」¥128.5' },
    { id: 'a0', ts: now - 24 * H, actorId: 'm2', kind: 'expense', text: '从资金池支付「熊猫基地讲解」¥480' },
    { id: 'a2', ts: now - 5 * H, actorId: 'm7', kind: 'expense', text: '记了一笔「都江堰包车」¥880（6 人分摊）' },
    { id: 'a3', ts: now - 20 * H, actorId: 'm5', kind: 'task', text: '完成了「熊猫基地门票实名预约」' },
    { id: 'a4', ts: now - 50 * H, actorId: 'm6', kind: 'rsvp', text: '确认参加' },
    { id: 'a5', ts: now - 74 * H, actorId: 'm1', kind: 'lock', text: '定案：成都 6/25–6/28' },
    { id: 'a6', ts: now - 96 * H, actorId: 'm4', kind: 'join', text: '加入了旅行团' },
  ]
  return {
    version: 3,
    trip: { name: '2027 毕业旅行 · 七月前出发', originId: 'shanghai', maxMembers: 10, deadline: '2027-05-31', inviteCode: 'GRAD27' },
    members: structuredClone(DEMO_MEMBERS).map(m => ({ ...m, confirmed: !['m3', 'm8'].includes(m.id) })),
    votes: { m1: ['chengdu', 'xiamen'], m2: ['chengdu', 'chongqing'], m3: ['xiamen', 'qingdao'], m4: ['chongqing', 'chengdu'], m5: ['chengdu', 'dali'], m6: ['qingdao', 'xiamen'], m7: ['xiamen', 'dali'], m8: ['chengdu', 'xian'] },
    destId: 'chengdu', startDate: START, items: makeItems('chengdu'), expenses, currentId: 'm1',
    locked: { destId: 'chengdu', startDate: START, byRecommendation: true },
    tasks, activity, plan: defaultPlan(dest('chengdu'), 8),
    pool: { enabled: true, keeperId: 'm2', perPerson: 800 },
  }
}
