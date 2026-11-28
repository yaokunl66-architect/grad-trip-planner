import { useState } from 'react'
import { Plus, ArrowRight, Copy, Scale, PieChart, BarChart3, LineChart as LineIcon, Users, CircleCheck, Info } from 'lucide-react'
import type { Expense } from '../types'
import { useApp, copyText, log, uid } from '../store'
import { Card, CardHead, Button, Badge, Avatar, PageHead, Bar, Empty, Segmented, Tabs, Callout, yuan, useToast, cx, th, td } from '../components/ui'
import { Donut, GroupedBars, LineChart, SERIES } from '../components/charts'
import { balances, settle } from '../utils/settle'
import { isSpend, ledgerRows, poolStats, r2 } from '../utils/pool'
import { planVsActual, cumulative } from '../utils/analytics'
import { track } from '../utils/track'
import { CATS, AddExpense, TxnSheet, HandoverSheet } from './ledger/shared'
import Transactions from './ledger/Transactions'
import PoolTab from './ledger/PoolTab'

type Tab = 'overview' | 'txns' | 'pool' | 'settle'

export default function Ledger() {
  const { s } = useApp()
  const [tab, setTab] = useState<Tab>('overview')
  const [adding, setAdding] = useState(false)
  const [handover, setHandover] = useState(false)
  const [open, setOpen] = useState<Expense | null>(null)
  const transfers = settle(balances(s.members, s.expenses))
  const pool = poolStats(s)
  // 详情抽屉显示最新数据（作废后立即更新）
  const current = open ? s.expenses.find(e => e.id === open.id) ?? null : null

  return (
    <div>
      <PageHead title="账本" sub="每一笔钱从哪来、经谁手、花在哪，都可以追溯" action={<>
        {pool && <Button variant="secondary" onClick={() => setHandover(true)}>划拨池款</Button>}
        <Button onClick={() => setAdding(true)}><Plus size={16} />记一笔</Button>
      </>} />
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'overview', label: '概览' },
        { value: 'txns', label: '流水', count: s.expenses.length },
        ...(pool ? [{ value: 'pool' as Tab, label: '资金池' }] : []),
        { value: 'settle', label: '结算', count: transfers.length || undefined },
      ]} />
      {tab === 'overview' && <Overview />}
      {tab === 'txns' && <Transactions onOpen={setOpen} />}
      {tab === 'pool' && <PoolTab onOpen={setOpen} onHandover={() => setHandover(true)} />}
      {tab === 'settle' && <Settle />}
      <AddExpense open={adding} onClose={() => setAdding(false)} />
      <HandoverSheet open={handover} onClose={() => setHandover(false)} />
      <TxnSheet e={current} onClose={() => setOpen(null)} />
    </div>
  )
}

function Overview() {
  const { s } = useApp()
  const [chart, setChart] = useState<'pie' | 'bar' | 'line'>('pie')
  const real = s.expenses.filter(isSpend)
  const remain = balances(s.members, s.expenses)
  const rows = ledgerRows(s)
  const total = real.reduce((a, e) => a + e.amount, 0)
  const mine = remain.find(b => b.id === s.currentId)
  const pool = poolStats(s)
  const byCat = CATS.map(c => ({ label: c.k, color: c.c, value: real.filter(e => e.category === c.k).reduce((a, e) => a + e.amount, 0) })).filter(x => x.value > 0)
  const cum = cumulative(s)
  const stat = (k: string, v: string, h: string, tone?: string) => <div className="min-w-0 px-4 py-4 sm:px-5"><div className="text-[12px] text-muted">{k}</div><div className={cx('num mt-1 truncate text-[22px] font-semibold tracking-tight', tone)}>{v}</div><div className="mt-0.5 truncate text-[12px] text-muted">{h}</div></div>

  return (
    <div className="space-y-5">
      <Card pad={false} className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line lg:[&>*:nth-child(-n+2)]:border-b-0 [&>*:nth-child(odd)]:border-r [&>*:nth-child(odd)]:border-line lg:[&>*]:border-r-0">
        {stat('团队总支出', yuan(Math.round(total)), `${real.length} 笔有效消费`)}
        {stat('人均已花', yuan(Math.round(total / Math.max(1, s.members.length))), `${s.members.length} 人`)}
        {stat('资金池余额', pool ? yuan(pool.balance) : '未开启', pool ? `已用 ${Math.round(pool.usedRate * 100)}% · 预计${pool.projected < 0 ? `差 ${yuan(Math.round(-pool.projected))}` : `余 ${yuan(Math.round(pool.projected))}`}` : '可在资金池设置', pool && pool.projected < 0 ? 'text-amber-700' : 'text-ink')}
        {stat('我的待结', mine && Math.abs(mine.diff) >= 0.01 ? `${mine.diff > 0 ? '+' : '−'}${yuan(r2(Math.abs(mine.diff)))}` : '已结清', mine && mine.diff > 0.01 ? '待收回' : mine && mine.diff < -0.01 ? '待转出' : '无需操作', mine && mine.diff < -0.01 ? 'text-rose-600' : mine && mine.diff > 0.01 ? 'text-emerald-700' : 'text-ink')}
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHead icon={chart === 'pie' ? <PieChart /> : chart === 'bar' ? <BarChart3 /> : <LineIcon />} title={chart === 'pie' ? '支出构成' : chart === 'bar' ? '计划 vs 实际' : '累计支出走势'}
            sub={chart === 'pie' ? '全团有效消费，按类别' : chart === 'bar' ? '计划 = 预算拼图人均 × 人数' : '红线 = Σ(每人预算上限 − 往返交通)'}
            action={<Segmented value={chart} onChange={setChart} items={[{ value: 'pie', label: '构成' }, { value: 'bar', label: '对比' }, { value: 'line', label: '走势' }]} />} />
          {chart === 'pie' && (byCat.length ? <Donut items={byCat} center={<div className="num text-lg font-semibold text-ink">{yuan(Math.round(total))}</div>} sub="全团合计" /> : <Empty icon={<PieChart size={22} />} title="还没有消费" />)}
          {chart === 'bar' && <GroupedBars groups={planVsActual(s)} series={[{ name: '计划', color: SERIES[0] }, { name: '实际', color: SERIES[1] }]} />}
          {chart === 'line' && <LineChart labels={cum.labels} series={[{ name: '计划累计', color: SERIES[0], values: cum.planned }, { name: '实际累计', color: SERIES[1], values: cum.actual, area: true }]} refLine={{ value: cum.budget, label: '预算上限' }} />}
        </Card>

        <Card pad={false} className="min-w-0 lg:col-span-2">
          <div className="p-4 sm:p-5"><CardHead className="!mb-0" icon={<Users />} title="成员账户" sub="待结 = 垫付 + 交池 − 应摊 − 代管池款" /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px]">
              <thead className="border-y border-line bg-slate-50/80"><tr><th className={th}>成员</th><th className={cx(th, 'text-right')}>垫付</th>{s.pool?.enabled && <th className={cx(th, 'text-right')}>交池</th>}<th className={cx(th, 'text-right')}>应摊</th><th className={cx(th, 'text-right')}>待结</th></tr></thead>
              <tbody className="divide-y divide-line">
                {s.members.map((m, i) => { const rm = remain[i], r = rows[i]; return (
                  <tr key={m.id} className={cx(m.id === s.currentId && 'bg-slate-50')}>
                    <td className={td}><span className="flex items-center gap-2 whitespace-nowrap"><Avatar m={m} size={22} />{m.name}{r.holding > 0.009 && <span className="text-[11px] text-muted">代管{Math.round(r.holding)}</span>}</span></td>
                    <td className={cx(td, 'num text-right')}>{Math.round(r.personal).toLocaleString()}</td>
                    {s.pool?.enabled && <td className={cx(td, 'num text-right')}>{Math.round(r.deposited).toLocaleString()}</td>}
                    <td className={cx(td, 'num text-right')}>{Math.round(r.owed).toLocaleString()}</td>
                    <td className={cx(td, 'num text-right font-semibold', rm.diff > 0.004 ? 'text-emerald-700' : rm.diff < -0.004 ? 'text-rose-600' : 'text-slate-400')}>{Math.abs(rm.diff) < 0.005 ? '0' : `${rm.diff > 0 ? '+' : '−'}${Math.abs(rm.diff).toFixed(2)}`}</td>
                  </tr>
                ) })}
              </tbody>
              <tfoot className="border-t border-line bg-slate-50/80"><tr><td className={cx(td, 'font-medium')}>合计</td><td className={cx(td, 'num text-right')}>{Math.round(rows.reduce((a, r) => a + r.personal, 0)).toLocaleString()}</td>{s.pool?.enabled && <td className={cx(td, 'num text-right')}>{Math.round(rows.reduce((a, r) => a + r.deposited, 0)).toLocaleString()}</td>}<td className={cx(td, 'num text-right')}>{Math.round(rows.reduce((a, r) => a + r.owed, 0)).toLocaleString()}</td><td className={cx(td, 'num text-right font-semibold')}>{Math.abs(remain.reduce((a, b) => a + b.diff, 0)).toFixed(2)}</td></tr></tfoot>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Settle() {
  const { s, up } = useApp()
  const toast = useToast()
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '已退出'
  const real = s.expenses.filter(isSpend)
  const done = s.expenses.filter(e => e.kind === 'transfer' && !e.voided)
  const transfers = settle(balances(s.members, s.expenses))
  const naive = real.reduce((a, e) => a + e.participants.filter(p => p !== e.payerId).length, 0)
  const total = real.reduce((a, e) => a + e.amount, 0)
  const text = `${s.trip.name} · 结算清单\n共 ${real.length} 笔消费，合计 ${yuan(r2(total))}${s.pool?.enabled ? '（含资金池结余退款）' : ''}\n\n` + (transfers.length ? transfers.map((t, i) => `${i + 1}. ${name(t.from)} → ${name(t.to)}  ${yuan(t.amount)}`).join('\n') : '已全部结清') + `\n\n转完请在账本里点「已转」`
  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="min-w-0 lg:col-span-3">
        <CardHead icon={<Scale />} title="最简结算清单" sub={naive > transfers.length ? `逐笔 AA 需转账 ${naive} 次，压缩为 ${transfers.length} 次` : '转完点「已转」自动核销'}
          action={transfers.length > 0 && <Button size="sm" variant="secondary" onClick={async () => { if (await copyText(text)) { track('settle_copy'); toast('结算清单已复制') } }}><Copy size={14} />复制清单</Button>} />
        <div className="mb-4 flex items-center gap-3"><Bar value={done.length / Math.max(1, done.length + transfers.length)} className="flex-1" color="bg-ink" /><span className="num text-[12px] text-muted">已核销 {done.length}/{done.length + transfers.length}</span></div>
        {transfers.length === 0 ? <Callout tone="good" icon={<CircleCheck />}>账已全部结清，谁也不欠谁。</Callout> : (
          <div className="overflow-hidden rounded-xl border border-line">
            {transfers.map((t, i) => { const f = s.members.find(m => m.id === t.from)!, to = s.members.find(m => m.id === t.to)!; const refund = s.pool?.enabled && t.from === s.pool.keeperId; return (
              <div key={t.from + t.to} className={cx('flex items-center gap-3 px-3 py-3', i > 0 && 'border-t border-line', (t.from === s.currentId || t.to === s.currentId) && 'bg-slate-50')}>
                <span className="num w-5 text-[12px] text-muted">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="hidden sm:inline-flex"><Avatar m={f} size={24} /></span><span className="shrink-0 text-sm font-medium text-ink">{f.name}</span>
                  <ArrowRight size={14} className="shrink-0 text-slate-400" />
                  <span className="hidden sm:inline-flex"><Avatar m={to} size={24} /></span><span className="min-w-0 truncate text-sm font-medium text-ink">{to.name}</span>
                  {refund && <Badge tone="blue">含池结余</Badge>}
                </div>
                <span className="num text-[15px] font-semibold text-ink">{yuan(t.amount)}</span>
                <Button size="sm" variant={t.from === s.currentId ? 'dark' : 'secondary'} onClick={() => {
                  track('transfer_mark', { amount: t.amount })
                  up(x => { x.expenses.unshift({ id: 't' + uid(), title: `${f.name} 转给 ${to.name}`, payerId: t.from, amount: t.amount, category: '转账', participants: [t.to], kind: 'transfer', ts: Date.now(), createdBy: x.currentId, note: '按最简结算清单' }); log(x, 'transfer', `标记 ${f.name} → ${to.name} ${yuan(t.amount)} 已转`) })
                  toast('已核销')
                }}>已转</Button>
              </div>
            ) })}
          </div>
        )}
      </Card>
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <Callout tone="info" icon={<Info />} title="结算规则">
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[12.5px]">
            <li>按分精确计算每人「已付 − 应摊」，再用贪心算法让每笔转账至少结清一人，转账次数最少。</li>
            {s.pool?.enabled && <li>资金池结余由代管人在清单中直接退回；个人垫付的报销、池款不足的补交都并入同一张清单，即「多退少补」。</li>}
            {s.pool?.enabled && <li>行程中途结算等于提前解散资金池，建议回来后统一结算。</li>}
            <li>「已转」会生成一条结算流水，可在流水中查看或作废。</li>
          </ul>
        </Callout>
      </div>
    </div>
  )
}
