import { useState } from 'react'
import { Receipt, ArrowRight, Copy, Check, Trash2, Scale } from 'lucide-react'
import type { State } from '../types'
import { Avatar, Badge, Btn, Card, Field, H2, inputCls, yuan } from './ui'
import { balances, settle } from '../utils/settle'
import { copyText, uid } from '../store'

type Props = { s: State; up: (fn: (d: State) => void) => void }
const CATS = ['住宿', '餐饮', '交通', '门票', '娱乐', '其他']

export default function Expenses({ s, up }: Props) {
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '已退出'
  const bals = balances(s.members, s.expenses)
  const transfers = settle(bals)
  const total = s.expenses.reduce((a, e) => a + e.amount, 0)
  const [f, setF] = useState({ title: '', amount: '', category: '餐饮', payerId: s.currentId, participants: s.members.map(m => m.id) })
  const [copied, setCopied] = useState(false)
  const allOn = f.participants.length === s.members.length
  const text = `💸 ${s.trip.name} 结算清单\n总支出 ${yuan(total)}，共 ${s.expenses.length} 笔\n` + (transfers.length ? transfers.map(t => `${name(t.from)} → ${name(t.to)}：${yuan(t.amount)}`).join('\n') : '已结清，无需转账') + `\n（共 ${transfers.length} 笔转账即可结清）`

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-violet-50 to-cyan-50">
        <H2 icon={<Scale size={18} />} title="最简结算" sub={`共 ${s.expenses.length} 笔、${yuan(total)}；贪心算法将 ${s.members.length} 人的账压缩为 ${transfers.length} 笔转账`} />
        <div className="space-y-2">
          {transfers.length === 0 && <div className="text-sm text-slate-500">🎉 已全部结清</div>}
          {transfers.map((t, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl bg-white p-2.5 text-sm">
              <span className="min-w-0 truncate font-medium text-slate-700">{name(t.from)}</span><ArrowRight size={14} className="shrink-0 text-slate-400" />
              <span className="min-w-0 truncate font-medium text-slate-700">{name(t.to)}</span><span className="ml-auto font-bold text-violet-600 tabular-nums">{yuan(t.amount)}</span>
            </div>
          ))}
        </div>
        <Btn className="mt-3" onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? '已复制' : '复制结算文案'}</Btn>
      </Card>

      <Card>
        <H2 icon={<Receipt size={18} />} title="每人账单" sub="差额为正 = 应收回，为负 = 应补给；全员差额之和恒为 0" />
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[320px] text-sm">
            <thead><tr className="text-left text-xs text-slate-400"><th className="px-1 py-1 font-medium">成员</th><th className="px-1 text-right font-medium">已付</th><th className="px-1 text-right font-medium">应付</th><th className="px-1 text-right font-medium">差额</th></tr></thead>
            <tbody>
              {bals.map(b => { const m = s.members.find(x => x.id === b.id)!; return (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="px-1 py-1.5"><span className="flex items-center gap-1.5"><Avatar m={m} size={22} />{m.name}</span></td>
                  <td className="px-1 text-right tabular-nums">{yuan(b.paid)}</td><td className="px-1 text-right tabular-nums">{yuan(b.owed)}</td>
                  <td className={`px-1 text-right font-semibold tabular-nums ${b.diff > 0.004 ? 'text-emerald-600' : b.diff < -0.004 ? 'text-rose-500' : 'text-slate-400'}`}>{b.diff > 0.004 ? '+' : ''}{yuan(+b.diff.toFixed(2))}</td>
                </tr>) })}
              <tr className="border-t border-slate-200 text-xs text-slate-500"><td className="px-1 py-1.5">合计</td><td className="px-1 text-right">{yuan(+bals.reduce((a, b) => a + b.paid, 0).toFixed(2))}</td><td className="px-1 text-right">{yuan(+bals.reduce((a, b) => a + b.owed, 0).toFixed(2))}</td><td className="px-1 text-right">{yuan(Math.abs(+bals.reduce((a, b) => a + b.diff, 0).toFixed(2)))}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <H2 icon={<Receipt size={18} />} title="记一笔" sub="支持部分成员分摊，如「只有 5 人去了酒吧」" />
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2"><Field label="事项"><input className={inputCls} value={f.title} placeholder="如：晚餐火锅" onChange={e => setF({ ...f, title: e.target.value })} /></Field></div>
          <Field label="金额 ¥"><input type="number" min={0} step="0.01" className={inputCls} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="类别"><select className={inputCls} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Field>
          <div className="col-span-2"><Field label="付款人"><select className={inputCls} value={f.payerId} onChange={e => setF({ ...f, payerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field></div>
        </div>
        <div className="mt-3 text-xs font-medium text-slate-500">参与分摊（{f.participants.length} 人{+f.amount > 0 && f.participants.length ? `，人均 ${yuan(+(+f.amount / f.participants.length).toFixed(2))}` : ''}）
          <button className="ml-2 text-cyan-600" onClick={() => setF({ ...f, participants: allOn ? [] : s.members.map(m => m.id) })}>{allOn ? '全不选' : '全选'}</button></div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {s.members.map(m => { const on = f.participants.includes(m.id); return (
            <button key={m.id} onClick={() => setF({ ...f, participants: on ? f.participants.filter(x => x !== m.id) : [...f.participants, m.id] })}
              className={`rounded-full px-2.5 py-1 text-xs ring-1 ${on ? 'bg-cyan-500 text-white ring-cyan-500' : 'bg-white text-slate-500 ring-slate-200'}`}>{m.name}</button>) })}
        </div>
        <Btn className="mt-3" disabled={!f.title.trim() || !(+f.amount > 0) || !f.participants.length || !s.members.some(m => m.id === f.payerId)} onClick={() => {
          up(d => { d.expenses.unshift({ id: uid(), title: f.title.trim(), amount: Math.round(+f.amount * 100) / 100, category: f.category, payerId: f.payerId, participants: d.members.filter(m => f.participants.includes(m.id)).map(m => m.id) }) })
          setF({ ...f, title: '', amount: '' })
        }}>记账</Btn>
      </Card>

      <Card>
        <H2 icon={<Receipt size={18} />} title={`账单明细（${s.expenses.length}）`} />
        <div className="divide-y divide-slate-100">
          {s.expenses.map(e => (
            <div key={e.id} className="flex items-start gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-700">{e.title}<Badge tone="slate">{e.category}</Badge></div>
                <div className="mt-0.5 text-xs text-slate-500">{name(e.payerId)} 付款 · {e.participants.length === s.members.length ? '全员' : e.participants.map(name).join('、')} 分摊（{e.participants.length} 人）</div>
              </div>
              <div className="shrink-0 text-right font-semibold tabular-nums text-slate-800">{yuan(e.amount)}</div>
              <button aria-label="删除" className="shrink-0 rounded-lg p-1 text-slate-300 hover:text-rose-500" onClick={() => up(d => { d.expenses = d.expenses.filter(x => x.id !== e.id) })}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
