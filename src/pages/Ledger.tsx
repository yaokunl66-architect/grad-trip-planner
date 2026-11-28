import { useState } from 'react'
import { Plus, ArrowRight, Copy, Scale, Receipt, PieChart, Trash2, CircleCheck, BedDouble, Utensils, Bus, Ticket, Music, Package, ArrowLeftRight, Users, Landmark, BarChart3, LineChart as LineIcon } from 'lucide-react'
import type { Expense } from '../types'
import { useApp, copyText, log, uid } from '../store'
import { Card, CardHead, Button, Badge, Avatar, PageHead, Sheet, Field, Bar, Stat, Empty, Segmented, inputCls, yuan, ago, useToast, cx } from '../components/ui'
import { Donut, GroupedBars, LineChart, CAT_COLORS, SERIES } from '../components/charts'
import PoolCard from '../components/PoolCard'
import { balances, settle } from '../utils/settle'
import { isSpend, ledgerRows, r2 } from '../utils/pool'
import { planVsActual, cumulative } from '../utils/analytics'
import { dest } from '../data/destinations'
import { addDays, mmdd } from '../utils/date'
import { track } from '../utils/track'

const CATS = [
  { k: '住宿', icon: BedDouble }, { k: '餐饮', icon: Utensils }, { k: '交通', icon: Bus },
  { k: '门票', icon: Ticket }, { k: '娱乐', icon: Music }, { k: '其他', icon: Package },
].map(c => ({ ...c, c: CAT_COLORS[c.k] }))
const cat = (k: string) => CATS.find(c => c.k === k) ?? CATS[5]

export default function Ledger() {
  const { s, up } = useApp()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [chart, setChart] = useState<'pie' | 'bar' | 'line'>('pie')
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '已退出'
  const real = s.expenses.filter(isSpend)
  const done = s.expenses.filter(e => e.kind === 'transfer')
  const remain = balances(s.members, s.expenses)
  const rows = ledgerRows(s)
  const transfers = settle(remain)
  const total = real.reduce((a, e) => a + e.amount, 0)
  const mine = remain.find(b => b.id === s.currentId)
  const byCat = CATS.map(c => ({ label: c.k, color: c.c, value: real.filter(e => e.category === c.k).reduce((a, e) => a + e.amount, 0) })).filter(x => x.value > 0)
  const naive = real.reduce((a, e) => a + e.participants.filter(p => p !== e.payerId).length, 0)
  const cum = cumulative(s)
  const text = `💸 ${s.trip.name} · 结算清单\n共 ${real.length} 笔消费，合计 ${yuan(r2(total))}${s.pool?.enabled ? '（已含资金池结余退款）' : ''}\n\n` +
    (transfers.length ? transfers.map((t, i) => `${i + 1}. ${name(t.from)} → ${name(t.to)}  ${yuan(t.amount)}`).join('\n') : '已全部结清') + `\n\n转完请在账本里点「已转」✅`

  return (
    <div>
      <PageHead title="账本" sub="资金池、个人垫付、谁该转给谁，一目了然" action={<Button onClick={() => setOpen(true)}><Plus size={16} />记一笔</Button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="!p-4"><Stat label="团队总支出" value={yuan(Math.round(total))} hint={`${real.length} 笔消费`} /></Card>
        <Card className="!p-4"><Stat label="人均已花" value={yuan(Math.round(total / Math.max(1, s.members.length)))} hint={`${s.members.length} 人`} /></Card>
        <Card className="!p-4"><Stat label="我的待结" value={mine && Math.abs(mine.diff) >= 0.01 ? `${mine.diff > 0 ? '+' : '-'}${yuan(r2(Math.abs(mine.diff)))}` : '已结清'} tone={mine && mine.diff < -0.01 ? 'rose' : mine && mine.diff > 0.01 ? 'green' : undefined} hint={mine && mine.diff > 0.01 ? '待收回' : mine && mine.diff < -0.01 ? '待转出' : '无需操作'} /></Card>
        <Card className="!p-4"><Stat label="结算进度" value={`${done.length}/${done.length + transfers.length}`} hint={transfers.length ? `还差 ${transfers.length} 笔` : '全部结清'} /><Bar value={done.length / Math.max(1, done.length + transfers.length)} className="mt-2" /></Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 space-y-5 lg:col-span-3">
          <PoolCard />

          <Card>
            <CardHead icon={chart === 'pie' ? <PieChart size={18} /> : chart === 'bar' ? <BarChart3 size={18} /> : <LineIcon size={18} />} title={chart === 'pie' ? '钱花在哪' : chart === 'bar' ? '预算 vs 实际（按类别）' : '累计支出走势'}
              sub={chart === 'pie' ? '全团实际消费占比' : chart === 'bar' ? '计划来自预算拼图（人均 × 人数）' : '实际累计 vs 计划累计，红线为团队现场预算上限'}
              action={<Segmented value={chart} onChange={setChart} items={[{ value: 'pie', label: '占比' }, { value: 'bar', label: '对比' }, { value: 'line', label: '走势' }]} />} />
            {chart === 'pie' && (byCat.length ? <Donut items={byCat} center={<div className="num text-lg font-semibold text-ink">{yuan(Math.round(total))}</div>} sub="全团实际" /> : <Empty icon={<PieChart size={22} />} title="还没有消费" />)}
            {chart === 'bar' && <GroupedBars groups={planVsActual(s)} series={[{ name: '计划', color: SERIES[0] }, { name: '实际', color: SERIES[1] }]} />}
            {chart === 'line' && <LineChart labels={cum.labels} series={[{ name: '计划累计', color: SERIES[0], values: cum.planned }, { name: '实际累计', color: SERIES[1], values: cum.actual, area: true }]} refLine={{ value: cum.budget, label: '预算上限' }} />}
          </Card>

          <Card>
            <CardHead icon={<Scale size={18} />} title="最简结算" sub={naive > transfers.length ? `两两结算需 ${naive} 笔，压缩为 ${transfers.length} 笔${s.pool?.enabled ? ' · 已含资金池多退少补' : ''}` : '转完点「已转」自动核销'}
              action={transfers.length > 0 && <Button size="sm" variant="secondary" onClick={async () => { if (await copyText(text)) { track('settle_copy'); toast('结算清单已复制') } }}><Copy size={14} />复制清单</Button>} />
            {transfers.length === 0 ? <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"><CircleCheck size={20} />账已全部结清</div> : (
              <ul className="space-y-2">
                {transfers.map(t => { const f = s.members.find(m => m.id === t.from)!, to = s.members.find(m => m.id === t.to)!; const isMe = t.from === s.currentId || t.to === s.currentId; const refund = s.pool?.enabled && t.from === s.pool.keeperId; return (
                  <li key={t.from + t.to} className={cx('flex items-center gap-3 rounded-xl border p-3', isMe ? 'border-brand-200 bg-brand-50/40' : 'border-line')}>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="hidden sm:inline-flex"><Avatar m={f} size={28} /></span><span className="shrink-0 text-sm font-medium text-ink">{f.name}</span>
                      <ArrowRight size={15} className="shrink-0 text-slate-400" />
                      <span className="hidden sm:inline-flex"><Avatar m={to} size={28} /></span><span className="min-w-0 truncate text-sm font-medium text-ink">{to.name}</span>
                      {refund && <Badge tone="blue" className="!text-[11px]">池结余</Badge>}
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
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[320px] text-[13px]">
                <thead><tr className="text-left text-[12px] text-muted"><th className="px-1 pb-2 font-medium">成员</th><th className="px-1 pb-2 text-right font-medium">垫付</th>{s.pool?.enabled && <th className="px-1 pb-2 text-right font-medium">交池</th>}<th className="px-1 pb-2 text-right font-medium">应摊</th><th className="px-1 pb-2 text-right font-medium">待结</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {s.members.map((m, i) => { const rm = remain[i], r = rows[i]; return (
                    <tr key={m.id} className={cx(m.id === s.currentId && 'bg-brand-50/40')}>
                      <td className="px-1 py-2"><span className="flex items-center gap-2"><Avatar m={m} size={22} /><span className="truncate">{m.name}</span></span></td>
                      <td className="num px-1 py-2 text-right text-slate-600">{Math.round(r.personal)}</td>
                      {s.pool?.enabled && <td className="num px-1 py-2 text-right text-slate-600">{Math.round(r.deposited)}</td>}
                      <td className="num px-1 py-2 text-right text-slate-600">{Math.round(r.owed)}</td>
                      <td className={cx('num px-1 py-2 text-right font-semibold', rm.diff > 0.004 ? 'text-emerald-600' : rm.diff < -0.004 ? 'text-rose-600' : 'text-slate-400')}>{Math.abs(rm.diff) < 0.005 ? '✓' : `${rm.diff > 0 ? '+' : '-'}${Math.abs(rm.diff).toFixed(2)}`}</td>
                    </tr>
                  ) })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">待结 = 垫付 + 交池 − 应摊{s.pool?.enabled ? ' − 保管人代持的池余额' : ''}。按分精确计算，全员之和恒为 0。</p>
          </Card>
        </div>
      </div>

      <AddExpense open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function ExpenseRow({ e, name, n, onDelete }: { e: Expense; name: (id: string) => string; n: number; onDelete: () => void }) {
  const isT = e.kind === 'transfer', isD = e.kind === 'deposit'
  const c = isT ? { icon: ArrowLeftRight, c: '#008a17' } : isD ? { icon: Landmark, c: '#257de0' } : cat(e.category)
  return (
    <li className="group flex items-center gap-3 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: c.c + '1a', color: c.c }}><c.icon size={18} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm font-medium text-ink"><span className="truncate">{e.title}</span>{isT && <Badge tone="green">已转</Badge>}{e.fromPool && <Badge tone="blue">池付</Badge>}</div>
        <div className="truncate text-[12px] text-muted">{isT ? '结算转账' : isD ? `交给 ${name(e.participants[0])} 保管` : `${e.fromPool ? '资金池' : name(e.payerId)}付款 · ${e.participants.length === n ? '全员' : `${e.participants.length} 人`}分摊`}{e.day != null && !isT ? ` · ${e.day < 0 ? '行前' : `D${e.day + 1}`}` : ''}{e.ts ? ` · ${ago(e.ts)}` : ''}</div>
      </div>
      <div className="text-right"><div className={cx('num text-sm font-semibold', isT ? 'text-emerald-700' : 'text-ink')}>{yuan(e.amount)}</div>{!isT && !isD && <div className="num text-[11px] text-muted">人均 {yuan(r2(e.amount / e.participants.length))}</div>}</div>
      <button aria-label={isT ? '撤销' : '删除'} onClick={onDelete} className="shrink-0 rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15} /></button>
    </li>
  )
}

function AddExpense({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const poolOn = !!s.pool?.enabled
  const blank = () => ({ title: '', amount: '', category: '餐饮', payerId: s.currentId, participants: s.members.map(m => m.id), fromPool: poolOn, day: 0 })
  const [f, setF] = useState(blank)
  const [was, setWas] = useState(false)
  if (open && !was) { setWas(true); setF(blank()) }
  if (!open && was) setWas(false)
  const amt = +f.amount
  const ok = f.title.trim() && amt > 0 && f.participants.length > 0
  const allOn = f.participants.length === s.members.length
  return (
    <Sheet open={open} onClose={onClose} title="记一笔" footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={!ok} onClick={() => {
      const payer = f.fromPool && poolOn ? s.pool!.keeperId : f.payerId
      track('expense_add', { category: f.category, participants: f.participants.length, fromPool: f.fromPool })
      up(x => { x.expenses.unshift({ id: uid(), title: f.title.trim(), amount: r2(amt), category: f.category, payerId: payer, participants: x.members.filter(m => f.participants.includes(m.id)).map(m => m.id), kind: 'expense', fromPool: f.fromPool && poolOn, day: f.day, ts: Date.now() }); log(x, 'expense', `${f.fromPool && poolOn ? '从资金池支付' : '记了一笔'}「${f.title.trim()}」${yuan(r2(amt))}${f.participants.length < x.members.length ? `（${f.participants.length} 人分摊）` : ''}`) })
      toast('已记账'); onClose()
    }}>保存{ok ? ` · 人均 ${yuan(r2(amt / f.participants.length))}` : ''}</Button></>}>
      <div className="space-y-4">
        <div className="flex items-baseline gap-2 rounded-2xl bg-slate-50 px-4 py-3"><span className="text-2xl font-semibold text-muted">¥</span><input autoFocus type="number" inputMode="decimal" min={0} step="0.01" aria-label="金额" placeholder="0.00" className="num w-full bg-transparent text-3xl font-semibold text-ink outline-none placeholder:text-slate-300" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></div>
        <Field label="事项"><input className={inputCls} value={f.title} placeholder="如：晚饭火锅" onChange={e => setF({ ...f, title: e.target.value })} /></Field>
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-slate-700">类别</div>
          <div className="grid grid-cols-6 gap-1.5">
            {CATS.map(c => <button key={c.k} onClick={() => setF({ ...f, category: c.k })} className={cx('flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] transition', f.category === c.k ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-line text-slate-600 hover:bg-slate-50')}><c.icon size={17} />{c.k}</button>)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {poolOn ? (
            <Field label="谁付的" className="col-span-2">
              <Segmented className="w-full" value={f.fromPool ? 'pool' : 'me'} onChange={v => setF({ ...f, fromPool: v === 'pool' })} items={[{ value: 'pool', label: '从资金池付' }, { value: 'me', label: '个人垫付' }]} />
            </Field>
          ) : null}
          {(!poolOn || !f.fromPool) && <Field label={poolOn ? '垫付人' : '谁付的'}><select className={inputCls} value={f.payerId} onChange={e => setF({ ...f, payerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}{m.id === s.currentId ? '（我）' : ''}</option>)}</select></Field>}
          <Field label="哪一天"><select className={inputCls} value={f.day} onChange={e => setF({ ...f, day: +e.target.value })}><option value={-1}>行前</option>{Array.from({ length: d.days }).map((_, i) => <option key={i} value={i}>D{i + 1} · {mmdd(addDays(start, i))}</option>)}</select></Field>
        </div>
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
