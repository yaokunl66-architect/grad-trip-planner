import { useState } from 'react'
import { GitFork, Wallet, ScrollText, UserSearch, Repeat2 } from 'lucide-react'
import type { Expense } from '../../types'
import { useApp } from '../../store'
import { Avatar, Badge, Button, Card, CardHead, Bar, inputCls, yuan, cx, th, td } from '../../components/ui'
import { Sankey, CAT_COLORS, SERIES } from '../../components/charts'
import PoolCard from '../../components/PoolCard'
import { poolStats, poolStatement, memberTrace } from '../../utils/pool'
import { fmtTime, kindMeta, useName } from './shared'

/** 资金池：流向、代管分布、对账单、个人追溯 */
export default function PoolTab({ onOpen, onHandover }: { onOpen: (e: Expense) => void; onHandover: () => void }) {
  const { s } = useApp()
  const name = useName()
  const st = poolStats(s)
  const [who, setWho] = useState(s.currentId)
  if (!st) return <PoolCard />
  const stmt = poolStatement(s)
  const tr = memberTrace(s, who)
  const holders = Object.entries(st.holders).filter(([, v]) => Math.abs(v) >= 0.01).sort((a, b) => b[1] - a[1])
  const left = st.byMember.filter(b => b.paid > 0).map(b => ({ id: b.id, label: name(b.id), value: b.paid, color: SERIES[0] }))
  const right = [
    ...Object.entries(st.byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ id: 'c' + k, label: k, value: v, color: CAT_COLORS[k] ?? SERIES[5] })),
    ...holders.filter(([, v]) => v > 0).map(([id, v]) => ({ id: 'h' + id, label: `结余 · ${name(id)}`, value: v, color: '#98a2b3', sub: '代管' })),
  ]

  return (
    <div className="space-y-5">
      <PoolCard />

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHead icon={<GitFork size={18} />} title="资金流向" sub="出资人 → 资金池 → 用途 / 结余；悬停高亮一条流" />
          <Sankey left={left} center={{ id: 'pool', label: '资金池', value: st.deposited, color: '#101828' }} right={right} />
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardHead icon={<Wallet size={18} />} title="池款现在在谁手里" sub={`合计 ${yuan(st.balance)}，应与池余额一致`} action={<Button size="sm" variant="secondary" onClick={onHandover}><Repeat2 size={14} />划拨</Button>} />
          <ul className="space-y-3">
            {holders.map(([id, v]) => { const m = s.members.find(x => x.id === id); return (
              <li key={id} className="flex items-center gap-3">
                {m && <Avatar m={m} size={30} />}
                <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between text-[13px]"><span className="font-medium text-ink">{name(id)}{id === st.keeperId && <span className="ml-1.5 text-[11px] font-normal text-muted">保管人</span>}</span><span className="num font-semibold text-ink">{yuan(v)}</span></div><Bar value={v / Math.max(1, st.balance)} className="mt-1.5" color="bg-ink" /></div>
              </li>
            ) })}
          </ul>
          <div className={cx('mt-4 flex items-center justify-between rounded-lg px-3 py-2 text-[12px]', Math.abs(holders.reduce((a, [, v]) => a + v, 0) - st.balance) < 0.01 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800')}>
            <span>对账：代管合计 = 池余额</span><b className="num">{yuan(holders.reduce((a, [, v]) => a + v, 0))} / {yuan(st.balance)}</b>
          </div>
        </Card>
      </div>

      <Card pad={false}>
        <div className="p-4 sm:p-5"><CardHead className="!mb-0" icon={<ScrollText size={18} />} title="资金池对账单" sub={`${st.count.deposits} 笔存入 · ${st.count.handovers} 笔划拨 · ${st.count.spends} 笔支出 · 按时间顺序，含滚动余额`} /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-y border-line bg-slate-50/80"><tr><th className={th}>时间</th><th className={th}>摘要</th><th className={th}>经手</th><th className={cx(th, 'text-right')}>收入</th><th className={cx(th, 'text-right')}>支出</th><th className={cx(th, 'text-right')}>余额</th></tr></thead>
            <tbody className="divide-y divide-line">
              {stmt.map(({ e, delta, balance }) => { const k = kindMeta(e); return (
                <tr key={e.id} onClick={() => onOpen(e)} className={cx('cursor-pointer hover:bg-slate-50', e.voided && 'opacity-55')}>
                  <td className={cx(td, 'num whitespace-nowrap text-muted')}>{fmtTime(e.ts)}</td>
                  <td className={td}><span className="flex items-center gap-2"><Badge tone={k.tone}>{k.label}</Badge><span className={cx('text-ink', e.voided && 'line-through')}>{e.title}</span>{e.voided && <Badge tone="rose">作废</Badge>}</span></td>
                  <td className={cx(td, 'whitespace-nowrap')}>{e.kind === 'handover' ? `${name(e.payerId)} → ${name(e.participants[0])}` : e.kind === 'deposit' ? `${name(e.payerId)} → ${name(e.participants[0])}` : name(e.payerId)}</td>
                  <td className={cx(td, 'num text-right text-[#257de0]')}>{delta > 0 ? yuan(delta) : e.kind === 'handover' && !e.voided ? <span className="text-muted">内部 {yuan(e.amount)}</span> : ''}</td>
                  <td className={cx(td, 'num text-right text-ink')}>{delta < 0 ? yuan(-delta) : ''}</td>
                  <td className={cx(td, 'num text-right font-semibold text-ink')}>{yuan(balance)}</td>
                </tr>
              ) })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHead icon={<UserSearch size={18} />} title="我的钱去哪了" sub="按每笔池付消费中的个人分摊逐笔追溯" action={<select aria-label="选择成员" className={cx(inputCls, '!h-8 !w-auto !text-[13px]')} value={who} onChange={e => setWho(e.target.value)}>{s.members.map(m => <option key={m.id} value={m.id}>{m.id === s.currentId ? `我（${m.name}）` : m.name}</option>)}</select>} />
        <div className="grid grid-cols-3 gap-3">
          <div><div className="text-[12px] text-muted">已存入</div><div className="num mt-0.5 text-xl font-semibold text-ink">{yuan(tr.deposited)}</div></div>
          <div><div className="text-[12px] text-muted">已用于</div><div className="num mt-0.5 text-xl font-semibold text-ink">{yuan(tr.used)}</div></div>
          <div><div className="text-[12px] text-muted">{tr.left >= 0 ? '剩余可退' : '需补交'}</div><div className={cx('num mt-0.5 text-xl font-semibold', tr.left >= 0 ? 'text-emerald-700' : 'text-rose-600')}>{yuan(Math.abs(tr.left))}</div></div>
        </div>
        {tr.deposited > 0 && <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-slate-100">{tr.uses.map(u => <div key={u.e.id} className="h-full border-r-2 border-white" style={{ width: `${(u.share / tr.deposited) * 100}%`, background: CAT_COLORS[u.e.category] ?? SERIES[5] }} title={`${u.e.title} ${yuan(u.share)}`} />)}</div>}
        <ul className="mt-4 divide-y divide-line">
          {tr.uses.length === 0 && <li className="py-3 text-[13px] text-muted">还没有用到这位成员的池款</li>}
          {tr.uses.map(u => (
            <li key={u.e.id}><button onClick={() => onOpen(u.e)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-slate-50">
              <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: CAT_COLORS[u.e.category] ?? SERIES[5] }} />
              <div className="min-w-0 flex-1"><div className="truncate text-[13px] text-ink">{u.e.title}</div><div className="truncate text-[12px] text-muted">{fmtTime(u.e.ts)} · {name(u.e.payerId)} 经手 · 共 {yuan(u.e.amount)} ÷ {u.e.participants.length} 人</div></div>
              <span className="num text-[13px] font-semibold text-ink">{yuan(u.share)}</span>
            </button></li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
