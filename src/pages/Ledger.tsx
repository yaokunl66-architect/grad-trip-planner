import { useState } from 'react'
import { Plus, ArrowRight, Copy, Scale, Receipt, PieChart, Trash2, CircleCheck, BedDouble, Utensils, Bus, Ticket, Music, Package, ArrowLeftRight, Users } from 'lucide-react'
import type { Expense } from '../types'
import { useApp, copyText, log, uid } from '../store'
import { Card, CardHead, Button, Badge, Avatar, PageHead, Sheet, Field, Bar, Stat, Empty, inputCls, yuan, ago, useToast, cx } from '../components/ui'
import { balances, settle } from '../utils/settle'
import { track } from '../utils/track'

const CATS = [
  { k: '住宿', icon: BedDouble, c: '#1f9c89' }, { k: '餐饮', icon: Utensils, c: '#f59e0b' }, { k: '交通', icon: Bus, c: '#6366f1' },
  { k: '门票', icon: Ticket, c: '#ec4899' }, { k: '娱乐', icon: Music, c: '#0ea5e9' }, { k: '其他', icon: Package, c: '#94a3b8' },
]
const cat = (k: string) => CATS.find(c => c.k === k) ?? CATS[5]
const r2 = (n: number) => Math.round(n * 100) / 100

export default function Ledger() {
  const { s, up } = useApp()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '已退出'
  const real = s.expenses.filter(e => e.kind !== 'transfer')
  const done = s.expenses.filter(e => e.kind === 'transfer')
  const spend = balances(s.members, real)
  const remain = balances(s.members, s.expenses)
  const transfers = settle(remain)
  const total = real.reduce((a, e) => a + e.amount, 0)
  const mine = remain.find(b => b.id === s.currentId)
  const byCat = CATS.map(c => ({ ...c, v: real.filter(e => e.category === c.k).reduce((a, e) => a + e.amount, 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)
  const naive = (() => { let n = 0; real.forEach(e => { n += e.participants.filter(p => p !== e.payerId).length }); return n })()
  const text = `💸 ${s.trip.name} · 结算清单\n共 ${real.length} 笔消费，合计 ${yuan(r2(total))}\n\n` +
    (transfers.length ? transfers.map((t, i) => `${i + 1}. ${name(t.from)} → ${name(t.to)}  ${yuan(t.amount)}`).join('\n') : '已全部结清') +
    `\n\n转完请在账本里点「已转」✅`

  return (
    <div>
      <PageHead title="账本" sub="谁付的、谁参与、谁该转给谁，一目了然" action={<Button onClick={() => setOpen(true)}><Plus size={16} />记一笔</Button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="!p-4"><Stat label="团队总支出" value={yuan(Math.round(total))} hint={`${real.length} 笔消费`} /></Card>
        <Card className="!p-4"><Stat label="人均" value={yuan(Math.round(total / Math.max(1, s.members.length)))} hint={`${s.members.length} 人`} /></Card>
        <Card className="!p-4"><Stat label="我的待结" value={mine && Math.abs(mine.diff) >= 0.01 ? `${mine.diff > 0 ? '+' : '-'}${yuan(r2(Math.abs(mine.diff)))}` : '已结清'} tone={mine && mine.diff < -0.01 ? 'rose' : mine && mine.diff > 0.01 ? 'green' : undefined} hint={mine && mine.diff > 0.01 ? '待收回' : mine && mine.diff < -0.01 ? '待转出' : '无需操作'} /></Card>
        <Card className="!p-4"><Stat label="结算进度" value={`${done.length}/${done.length + transfers.length}`} hint={transfers.length ? `还差 ${transfers.length} 笔` : '全部结清'} /><Bar value={done.length / Math.max(1, done.length + transfers.length)} className="mt-2" /></Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 space-y-5 lg:col-span-3">
          <Card>
            <CardHead icon={<Scale size={18} />} title="最简结算" sub={naive > transfers.length ? `两两结算需要 ${naive} 笔，压缩为 ${transfers.length} 笔` : '转完点「已转」自动核销'}
              action={transfers.length > 0 && <Button size="sm" variant="secondary" onClick={async () => { if (await copyText(text)) { track('settle_copy'); toast('结算清单已复制') } }}><Copy size={14} />复制清单</Button>} />
            {transfers.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"><CircleCheck size={20} />账已全部结清，谁也不欠谁</div>
            ) : (
              <ul className="space-y-2">
                {transfers.map(t => { const f = s.members.find(m => m.id === t.from)!, to = s.members.find(m => m.id === t.to)!; const isMe = t.from === s.currentId || t.to === s.currentId; return (
                  <li key={t.from + t.to} className={cx('flex items-center gap-3 rounded-xl border p-3', isMe ? 'border-brand-200 bg-brand-50/40' : 'border-line')}>
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="hidden sm:inline-flex"><Avatar m={f} size={30} /></span><span className="shrink-0 text-sm font-medium text-ink">{f.name}</span>
                      <ArrowRight size={15} className="shrink-0 text-slate-400" />
                      <span className="hidden sm:inline-flex"><Avatar m={to} size={30} /></span><span className="min-w-0 truncate text-sm font-medium text-ink">{to.name}</span>
                    </div>
                    <span className="num text-base font-semibold text-ink">{yuan(t.amount)}</span>
                    <Button size="sm" variant={t.from === s.currentId ? 'primary' : 'secondary'} onClick={() => {
                      track('transfer_mark', { amount: t.amount })
                      up(x => { x.expenses.unshift({ id: uid(), title: `${f.name} 转给 ${to.name}`, payerId: t.from, amount: t.amount, category: '转账', participants: [t.to], kind: 'transfer', ts: Date.now() }); log(x, 'transfer', `标记 ${f.name} → ${to.name} ${yuan(t.amount)} 已转`) })
                      toast('已核销这笔转账')
                    }}>已转</Button>
                  </li>
                ) })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHead icon={<Receipt size={18} />} title="明细" sub={`${s.expenses.length} 条记录`} />
            {s.expenses.length === 0 ? <Empty icon={<Receipt size={22} />} title="还没有记账" desc="谁先垫钱就记一笔，部分人参与也能分" action={<Button size="sm" onClick={() => setOpen(true)}><Plus size={14} />记一笔</Button>} /> : (
              <ul className="divide-y divide-line">
                {s.expenses.map(e => <ExpenseRow key={e.id} e={e} name={name} n={s.members.length} onDelete={() => { track(e.kind === 'transfer' ? 'transfer_undo' : 'expense_delete'); up(x => { x.expenses = x.expenses.filter(y => y.id !== e.id) }); toast(e.kind === 'transfer' ? '已撤销' : '已删除') }} />)}
              </ul>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card>
            <CardHead icon={<Users size={18} />} title="每人账单" sub="待结：正数待收回，负数待转出" />
            <table className="w-full text-[13px]">
              <thead><tr className="text-left text-[12px] text-muted"><th className="pb-2 font-medium">成员</th><th className="pb-2 text-right font-medium">垫付</th><th className="pb-2 text-right font-medium">应摊</th><th className="pb-2 text-right font-medium">待结</th></tr></thead>
              <tbody className="divide-y divide-line">
                {s.members.map((m, i) => { const rm = remain[i], sp = spend[i]; return (
                  <tr key={m.id} className={cx(m.id === s.currentId && 'bg-brand-50/40')}>
                    <td className="py-2"><span className="flex items-center gap-2"><Avatar m={m} size={24} /><span className="truncate">{m.name}</span></span></td>
                    <td className="num py-2 text-right text-slate-600">{yuan(Math.round(sp.paid))}</td>
                    <td className="num py-2 text-right text-slate-600">{yuan(Math.round(sp.owed))}</td>
                    <td className={cx('num py-2 text-right font-semibold', rm.diff > 0.004 ? 'text-emerald-600' : rm.diff < -0.004 ? 'text-rose-600' : 'text-slate-400')}>{Math.abs(rm.diff) < 0.005 ? '✓' : `${rm.diff > 0 ? '+' : '-'}${Math.abs(rm.diff).toFixed(2)}`}</td>
                  </tr>
                ) })}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] text-muted">按分精确计算，除不尽的零头依次分摊；全员待结之和恒为 0。</p>
          </Card>

          {byCat.length > 0 && (
            <Card>
              <CardHead icon={<PieChart size={18} />} title="花在哪了" />
              <div className="flex h-3 overflow-hidden rounded-full">{byCat.map(x => <div key={x.k} style={{ width: `${(x.v / total) * 100}%`, background: x.c }} />)}</div>
              <ul className="mt-4 space-y-2.5">
                {byCat.map(x => <li key={x.k} className="flex items-center gap-3 text-[13px]"><span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: x.c + '1a', color: x.c }}><x.icon size={16} /></span><span className="flex-1 text-slate-700">{x.k}</span><span className="num text-muted">{((x.v / total) * 100).toFixed(0)}%</span><span className="num w-20 text-right font-medium text-ink">{yuan(Math.round(x.v))}</span></li>)}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <AddExpense open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function ExpenseRow({ e, name, n, onDelete }: { e: Expense; name: (id: string) => string; n: number; onDelete: () => void }) {
  const isT = e.kind === 'transfer'
  const c = isT ? { icon: ArrowLeftRight, c: '#10b981' } : cat(e.category)
  return (
    <li className="group flex items-center gap-3 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: c.c + '1a', color: c.c }}><c.icon size={18} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm font-medium text-ink"><span className="truncate">{e.title}</span>{isT && <Badge tone="green">已转</Badge>}</div>
        <div className="truncate text-[12px] text-muted">{isT ? '结算转账' : `${name(e.payerId)} 付款 · ${e.participants.length === n ? '全员' : `${e.participants.length} 人`}分摊`}{e.ts ? ` · ${ago(e.ts)}` : ''}</div>
      </div>
      <div className="text-right"><div className={cx('num text-sm font-semibold', isT ? 'text-emerald-600' : 'text-ink')}>{yuan(e.amount)}</div>{!isT && <div className="num text-[11px] text-muted">人均 {yuan(r2(e.amount / e.participants.length))}</div>}</div>
      <button aria-label={isT ? '撤销' : '删除'} onClick={onDelete} className="shrink-0 rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15} /></button>
    </li>
  )
}

function AddExpense({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const blank = () => ({ title: '', amount: '', category: '餐饮', payerId: s.currentId, participants: s.members.map(m => m.id) })
  const [f, setF] = useState(blank)
  const [was, setWas] = useState(false)
  if (open && !was) { setWas(true); setF(blank()) }
  if (!open && was) setWas(false)
  const amt = +f.amount
  const ok = f.title.trim() && amt > 0 && f.participants.length > 0
  const allOn = f.participants.length === s.members.length
  return (
    <Sheet open={open} onClose={onClose} title="记一笔" footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={!ok} onClick={() => {
      track('expense_add', { category: f.category, participants: f.participants.length })
      up(x => { x.expenses.unshift({ id: uid(), title: f.title.trim(), amount: r2(amt), category: f.category, payerId: f.payerId, participants: x.members.filter(m => f.participants.includes(m.id)).map(m => m.id), kind: 'expense', ts: Date.now() }); log(x, 'expense', `记了一笔「${f.title.trim()}」${yuan(r2(amt))}${f.participants.length < x.members.length ? `（${f.participants.length} 人分摊）` : ''}`, f.payerId) })
      toast('已记账'); onClose()
    }}>保存{ok && f.participants.length ? ` · 人均 ${yuan(r2(amt / f.participants.length))}` : ''}</Button></>}>
      <div className="space-y-4">
        <div className="flex items-baseline gap-2 rounded-2xl bg-slate-50 px-4 py-3"><span className="text-2xl font-semibold text-muted">¥</span><input autoFocus type="number" inputMode="decimal" min={0} step="0.01" aria-label="金额" placeholder="0.00" className="num w-full bg-transparent text-3xl font-semibold text-ink outline-none placeholder:text-slate-300" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></div>
        <Field label="事项"><input className={inputCls} value={f.title} placeholder="如：晚饭火锅" onChange={e => setF({ ...f, title: e.target.value })} /></Field>
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-slate-700">类别</div>
          <div className="grid grid-cols-6 gap-1.5">
            {CATS.map(c => <button key={c.k} onClick={() => setF({ ...f, category: c.k })} className={cx('flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] transition', f.category === c.k ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-line text-slate-600 hover:bg-slate-50')}><c.icon size={17} />{c.k}</button>)}
          </div>
        </div>
        <Field label="谁付的"><select className={inputCls} value={f.payerId} onChange={e => setF({ ...f, payerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}{m.id === s.currentId ? '（我）' : ''}</option>)}</select></Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-slate-700"><span>谁参与分摊（{f.participants.length}/{s.members.length}）</span><button className="text-[12px] text-brand-700" onClick={() => setF({ ...f, participants: allOn ? [] : s.members.map(m => m.id) })}>{allOn ? '清空' : '全选'}</button></div>
          <div className="flex flex-wrap gap-1.5">
            {s.members.map(m => { const on = f.participants.includes(m.id); return (
              <button key={m.id} onClick={() => setF({ ...f, participants: on ? f.participants.filter(x => x !== m.id) : [...f.participants, m.id] })} className={cx('flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[12px] transition', on ? 'border-brand-400 bg-brand-50 text-brand-800' : 'border-line text-slate-400')}>
                <span className={cx(!on && 'opacity-40 grayscale')}><Avatar m={m} size={22} /></span>{m.name}
              </button>
            ) })}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
