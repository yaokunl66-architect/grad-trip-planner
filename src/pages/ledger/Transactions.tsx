import { useMemo, useState } from 'react'
import { Search, Download, ChevronRight, Receipt } from 'lucide-react'
import type { Expense } from '../../types'
import { useApp } from '../../store'
import { Avatar, Badge, Button, Card, Empty, Segmented, inputCls, yuan, cx, th, td } from '../../components/ui'
import { kindMeta, fmtTime, exportCsv, useName } from './shared'

type Kind = 'all' | 'spend' | 'pool' | 'transfer'

/** 流水：全部资金记录（消费 / 存入 / 划拨 / 结算），可筛选、搜索、导出，点击查看追溯 */
export default function Transactions({ onOpen }: { onOpen: (e: Expense) => void }) {
  const { s } = useApp()
  const name = useName()
  const [kind, setKind] = useState<Kind>('all')
  const [who, setWho] = useState('')
  const [q, setQ] = useState('')
  const [showVoid, setShowVoid] = useState(true)
  const rows = useMemo(() => s.expenses
    .filter(e => kind === 'all' || (kind === 'spend' ? (!e.kind || e.kind === 'expense') : kind === 'pool' ? (e.kind === 'deposit' || e.kind === 'handover' || e.fromPool) : e.kind === 'transfer'))
    .filter(e => !who || e.payerId === who || e.participants.includes(who) || e.createdBy === who)
    .filter(e => !q || (e.title + (e.note ?? '') + e.category).includes(q))
    .filter(e => showVoid || !e.voided)
    .sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)), [s.expenses, kind, who, q, showVoid])
  const sumAmt = rows.filter(e => !e.voided && (!e.kind || e.kind === 'expense')).reduce((a, e) => a + e.amount, 0)

  return (
    <Card pad={false}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:p-4">
        <Segmented value={kind} onChange={setKind} items={[{ value: 'all', label: '全部' }, { value: 'spend', label: '消费' }, { value: 'pool', label: '资金池' }, { value: 'transfer', label: '结算' }]} />
        <select aria-label="按成员筛选" className={cx(inputCls, '!h-9 !w-auto')} value={who} onChange={e => setWho(e.target.value)}><option value="">全部成员</option>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <label className="relative min-w-[140px] flex-1"><Search size={15} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" /><input className={cx(inputCls, '!h-9 pl-9')} placeholder="搜索事项或用途" value={q} onChange={e => setQ(e.target.value)} /></label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted"><input type="checkbox" checked={showVoid} onChange={e => setShowVoid(e.target.checked)} className="accent-[#101828]" />显示已作废</label>
        <Button size="sm" variant="secondary" onClick={() => exportCsv(s, rows)}><Download size={14} />导出 CSV</Button>
      </div>

      {rows.length === 0 ? <Empty icon={<Receipt size={22} />} title="没有符合条件的流水" /> : (
        <>
          {/* 桌面：表格 */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead className="bg-slate-50/80"><tr>
                <th className={th}>时间</th><th className={th}>事项</th><th className={th}>类型</th><th className={th}>付款 / 经手</th><th className={th}>分摊 / 收款</th><th className={th}>记账人</th><th className={cx(th, 'text-right')}>金额</th><th className="w-8" />
              </tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map(e => { const k = kindMeta(e); const flow = e.kind === 'deposit' || e.kind === 'handover' || e.kind === 'transfer'; return (
                  <tr key={e.id} onClick={() => onOpen(e)} className={cx('cursor-pointer transition hover:bg-slate-50', e.voided && 'opacity-55')}>
                    <td className={cx(td, 'num whitespace-nowrap text-muted')}>{fmtTime(e.ts)}</td>
                    <td className={td}><div className={cx('font-medium text-ink', e.voided && 'line-through')}>{e.title}</div>{e.note && <div className="max-w-[260px] truncate text-[12px] text-muted">{e.note}</div>}</td>
                    <td className={td}><div className="flex items-center gap-1.5"><Badge tone={k.tone}>{k.label}</Badge>{!flow && <span className="text-[12px] text-muted">{e.category}</span>}{e.voided && <Badge tone="rose">作废</Badge>}</div></td>
                    <td className={td}><span className="flex items-center gap-1.5 whitespace-nowrap">{(() => { const m = s.members.find(x => x.id === e.payerId); return m && <Avatar m={m} size={20} /> })()}{name(e.payerId)}</span></td>
                    <td className={cx(td, 'whitespace-nowrap')}>{flow ? name(e.participants[0]) : e.participants.length === s.members.length ? `全员 ${e.participants.length} 人` : `${e.participants.length} 人`}</td>
                    <td className={cx(td, 'whitespace-nowrap text-muted')}>{name(e.createdBy)}</td>
                    <td className={cx(td, 'num whitespace-nowrap text-right font-semibold', e.kind === 'deposit' ? 'text-[#257de0]' : 'text-ink')}>{e.kind === 'deposit' ? '+' : ''}{yuan(e.amount)}</td>
                    <td className="pr-3 text-slate-300"><ChevronRight size={16} /></td>
                  </tr>
                ) })}
              </tbody>
            </table>
          </div>
          {/* 移动：列表 */}
          <ul className="divide-y divide-line md:hidden">
            {rows.map(e => { const k = kindMeta(e); return (
              <li key={e.id}><button onClick={() => onOpen(e)} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', e.voided && 'opacity-55')}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: k.c + '18', color: k.c }}><k.icon size={17} /></span>
                <div className="min-w-0 flex-1"><div className={cx('truncate text-sm font-medium text-ink', e.voided && 'line-through')}>{e.title}</div><div className="truncate text-[12px] text-muted">{k.label} · {name(e.payerId)} · {fmtTime(e.ts)}{e.voided ? ' · 已作废' : ''}</div></div>
                <span className={cx('num shrink-0 text-sm font-semibold', e.kind === 'deposit' ? 'text-[#257de0]' : 'text-ink')}>{e.kind === 'deposit' ? '+' : ''}{yuan(e.amount)}</span>
              </button></li>
            ) })}
          </ul>
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[12px] text-muted"><span>共 {rows.length} 条{rows.some(e => e.voided) ? `（含 ${rows.filter(e => e.voided).length} 条作废）` : ''}</span><span>有效消费合计 <b className="num text-ink">{yuan(Math.round(sumAmt * 100) / 100)}</b></span></div>
        </>
      )}
    </Card>
  )
}
