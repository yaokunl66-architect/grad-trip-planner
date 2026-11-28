import { useState } from 'react'
import { Receipt, ArrowRight, Copy, Check, Trash2, Scale, PieChart, CircleCheck } from 'lucide-react'
import type { State } from '../types'
import { Avatar, Badge, Btn, Card, Field, H2, inputCls, yuan } from './ui'
import { balances, settle } from '../utils/settle'
import { copyText, uid } from '../store'
import { track } from '../utils/track'

type Props = { s: State; up: (fn: (d: State) => void) => void }
const CATS = ['住宿', '餐饮', '交通', '门票', '娱乐', '其他']
const CAT_COLOR: Record<string, string> = { 住宿: '#06b6d4', 餐饮: '#f59e0b', 交通: '#8b5cf6', 门票: '#ec4899', 娱乐: '#10b981', 其他: '#94a3b8' }
const r2 = (n: number) => Math.round(n * 100) / 100

export default function Expenses({ s, up }: Props) {
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '已退出'
  const real = s.expenses.filter(e => e.kind !== 'transfer')
  const done = s.expenses.filter(e => e.kind === 'transfer')
  // 消费口径（不含转账）用于展示「谁垫了多少、该摊多少」；全量口径用于计算「还差多少」
  const spend = balances(s.members, real)
  const remain = balances(s.members, s.expenses)
  const transfers = settle(remain)
  const total = real.reduce((a, e) => a + e.amount, 0)
  const byCat = CATS.map(c => ({ c, v: real.filter(e => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter(x => x.v > 0)
  const [f, setF] = useState({ title: '', amount: '', category: '餐饮', payerId: s.currentId, participants: s.members.map(m => m.id) })
  const [copied, setCopied] = useState(false)
  const allOn = f.participants.length === s.members.length
  const text = `💸 ${s.trip.name} 结算清单\n总消费 ${yuan(r2(total))}，共 ${real.length} 笔\n` +
    (transfers.length ? transfers.map(t => `${name(t.from)} → ${name(t.to)}：${yuan(t.amount)}`).join('\n') : '已结清，无需转账') +
    `\n（还需 ${transfers.length} 笔转账即可结清，转完请在工具里点「已转」）`

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-violet-50 to-cyan-50">
        <H2 icon={<Scale size={18} />} title="最简结算" sub={`共 ${real.length} 笔消费 ${yuan(r2(total))}；贪心算法压缩为最少转账，转完点「已转」自动核销`} />
        {(transfers.length > 0 || done.length > 0) && (
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-500"><span>结算进度</span><span>已转 {done.length} 笔 · 待转 {transfers.length} 笔</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-white"><div className="h-1.5 rounded-full bg-violet-400" style={{ width: `${(done.length / Math.max(1, done.length + transfers.length)) * 100}%` }} /></div>
          </div>
        )}
        <div className="space-y-2">
          {transfers.length === 0 && <div className="rounded-xl bg-white p-3 text-sm text-emerald-600">🎉 账已全部结清</div>}
          {transfers.map(t => (
            <div key={`${t.from}-${t.to}`} className="flex items-center gap-2 rounded-xl bg-white p-2.5 text-sm">
              <span className="min-w-0 truncate font-medium text-slate-700">{name(t.from)}</span><ArrowRight size={14} className="shrink-0 text-slate-400" />
              <span className="min-w-0 truncate font-medium text-slate-700">{name(t.to)}</span>
              <span className="ml-auto font-bold text-violet-600 tabular-nums">{yuan(t.amount)}</span>
              <button className="shrink-0 rounded-lg px-2 py-1 text-xs text-slate-500 ring-1 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-600" onClick={() => {
                track('transfer_mark', { amount: t.amount })
                up(d => { d.expenses.unshift({ id: uid(), title: `${name(t.from)} 转给 ${name(t.to)}`, payerId: t.from, amount: t.amount, category: '转账', participants: [t.to], kind: 'transfer' }) })
              }}>已转</button>
            </div>
          ))}
        </div>
        {transfers.length > 0 && <Btn className="mt-3" onClick={async () => { if (await copyText(text)) { track('settle_copy', { transfers: transfers.length }); setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? '已复制' : '复制结算文案'}</Btn>}
      </Card>

      <Card>
        <H2 icon={<Receipt size={18} />} title="每人账单" sub="待结为正 = 应收回，为负 = 应补给；全员待结之和恒为 0" />
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[320px] text-sm">
            <thead><tr className="text-left text-xs text-slate-400"><th className="px-1 py-1 font-medium">成员</th><th className="px-1 text-right font-medium">垫付</th><th className="px-1 text-right font-medium">应摊</th><th className="px-1 text-right font-medium">待结</th></tr></thead>
            <tbody>
              {s.members.map((m, i) => {
                const sp = spend[i], rm = remain[i]
                const used = m.budgetMax ? sp.owed / m.budgetMax : 0
                return (
                  <tr key={m.id} className="border-t border-slate-100">
                    <td className="px-1 py-1.5"><span className="flex items-center gap-1.5"><Avatar m={m} size={22} /><span className="min-w-0"><span className="block">{m.name}</span>
                      <span className={`block text-[10px] ${used > 0.8 ? 'text-rose-500' : 'text-slate-400'}`}>已用预算 {(used * 100).toFixed(0)}%</span></span></span></td>
                    <td className="px-1 text-right tabular-nums">{yuan(sp.paid)}</td><td className="px-1 text-right tabular-nums">{yuan(sp.owed)}</td>
                    <td className={`px-1 text-right font-semibold tabular-nums ${rm.diff > 0.004 ? 'text-emerald-600' : rm.diff < -0.004 ? 'text-rose-500' : 'text-slate-400'}`}>{Math.abs(rm.diff) < 0.005 ? '✓' : `${rm.diff > 0 ? '+' : '-'}${yuan(r2(Math.abs(rm.diff)))}`}</td>
                  </tr>
                )
              })}
              <tr className="border-t border-slate-200 text-xs text-slate-500"><td className="px-1 py-1.5">合计</td><td className="px-1 text-right">{yuan(r2(spend.reduce((a, b) => a + b.paid, 0)))}</td><td className="px-1 text-right">{yuan(r2(spend.reduce((a, b) => a + b.owed, 0)))}</td><td className="px-1 text-right">{yuan(Math.abs(r2(remain.reduce((a, b) => a + b.diff, 0))))}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>

      {byCat.length > 0 && (
        <Card>
          <H2 icon={<PieChart size={18} />} title="花在哪了" />
          <div className="flex h-3 overflow-hidden rounded-full">{byCat.map(x => <div key={x.c} style={{ width: `${(x.v / total) * 100}%`, background: CAT_COLOR[x.c] }} title={`${x.c} ${yuan(x.v)}`} />)}</div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            {byCat.map(x => <span key={x.c} className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: CAT_COLOR[x.c] }} />{x.c} {yuan(r2(x.v))}<span className="text-slate-400">{((x.v / total) * 100).toFixed(0)}%</span></span>)}
          </div>
        </Card>
      )}

      <Card>
        <H2 icon={<Receipt size={18} />} title="记一笔" sub="支持部分成员分摊，如「只有 5 人去了酒吧」" />
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2"><Field label="事项"><input className={inputCls} value={f.title} placeholder="如：晚餐火锅" onChange={e => setF({ ...f, title: e.target.value })} /></Field></div>
          <Field label="金额 ¥"><input type="number" min={0} step="0.01" inputMode="decimal" className={inputCls} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="类别"><select className={inputCls} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Field>
          <div className="col-span-2"><Field label="付款人"><select className={inputCls} value={f.payerId} onChange={e => setF({ ...f, payerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field></div>
        </div>
        <div className="mt-3 text-xs font-medium text-slate-500">参与分摊（{f.participants.length} 人{+f.amount > 0 && f.participants.length ? `，人均 ${yuan(r2(+f.amount / f.participants.length))}` : ''}）
          <button className="ml-2 text-cyan-600" onClick={() => setF({ ...f, participants: allOn ? [] : s.members.map(m => m.id) })}>{allOn ? '全不选' : '全选'}</button></div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {s.members.map(m => { const on = f.participants.includes(m.id); return (
            <button key={m.id} onClick={() => setF({ ...f, participants: on ? f.participants.filter(x => x !== m.id) : [...f.participants, m.id] })}
              className={`rounded-full px-2.5 py-1 text-xs ring-1 ${on ? 'bg-cyan-500 text-white ring-cyan-500' : 'bg-white text-slate-500 ring-slate-200'}`}>{m.name}</button>) })}
        </div>
        <Btn className="mt-3" disabled={!f.title.trim() || !(+f.amount > 0) || !f.participants.length || !s.members.some(m => m.id === f.payerId)} onClick={() => {
          track('expense_add', { category: f.category, participants: f.participants.length })
          up(d => { d.expenses.unshift({ id: uid(), title: f.title.trim(), amount: r2(+f.amount), category: f.category, payerId: f.payerId, participants: d.members.filter(m => f.participants.includes(m.id)).map(m => m.id), kind: 'expense' }) })
          setF({ ...f, title: '', amount: '' })
        }}>记账</Btn>
      </Card>

      <Card>
        <H2 icon={<Receipt size={18} />} title={`账单明细（${s.expenses.length}）`} />
        <div className="divide-y divide-slate-100">
          {s.expenses.map(e => {
            const isT = e.kind === 'transfer'
            return (
              <div key={e.id} className="flex items-start gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-700">{isT && <CircleCheck size={14} className="text-emerald-500" />}{e.title}<Badge tone={isT ? 'green' : 'slate'}>{e.category}</Badge></div>
                  {!isT && <div className="mt-0.5 text-xs text-slate-500">{name(e.payerId)} 付款 · {e.participants.length === s.members.length ? '全员' : e.participants.map(name).join('、')} 分摊（{e.participants.length} 人）</div>}
                </div>
                <div className={`shrink-0 text-right font-semibold tabular-nums ${isT ? 'text-emerald-600' : 'text-slate-800'}`}>{yuan(e.amount)}</div>
                <button aria-label={isT ? '撤销转账' : '删除'} title={isT ? '撤销' : '删除'} className="shrink-0 rounded-lg p-1 text-slate-300 hover:text-rose-500" onClick={() => { track(isT ? 'transfer_undo' : 'expense_delete'); up(d => { d.expenses = d.expenses.filter(x => x.id !== e.id) }) }}><Trash2 size={15} /></button>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
