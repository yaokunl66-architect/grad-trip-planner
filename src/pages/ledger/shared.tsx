import { useState } from 'react'
import { BedDouble, Utensils, Bus, Ticket, Music, Package, ArrowLeftRight, Landmark, Repeat2, Ban, CircleDot, FileClock, ShieldCheck } from 'lucide-react'
import type { Expense, State } from '../../types'
import { useApp, log, uid } from '../../store'
import { Avatar, Badge, Button, Field, Sheet, Segmented, inputCls, yuan, useToast, cx, th, td } from '../../components/ui'
import { CAT_COLORS } from '../../components/charts'
import { dest } from '../../data/destinations'
import { addDays, mmdd } from '../../utils/date'
import { holders, r2, traceOf } from '../../utils/pool'
import { track } from '../../utils/track'

export const CATS = [
  { k: '住宿', icon: BedDouble }, { k: '餐饮', icon: Utensils }, { k: '交通', icon: Bus },
  { k: '门票', icon: Ticket }, { k: '娱乐', icon: Music }, { k: '其他', icon: Package },
].map(c => ({ ...c, c: CAT_COLORS[c.k] }))

export function kindMeta(e: Expense) {
  if (e.kind === 'deposit') return { label: '存入', icon: Landmark, c: '#257de0', tone: 'blue' as const }
  if (e.kind === 'handover') return { label: '划拨', icon: Repeat2, c: '#6a4ce2', tone: 'violet' as const }
  if (e.kind === 'transfer') return { label: '结算', icon: ArrowLeftRight, c: '#008a17', tone: 'green' as const }
  const c = CATS.find(x => x.k === e.category) ?? CATS[5]
  return { label: e.fromPool ? '池付' : '垫付', icon: c.icon, c: c.c, tone: e.fromPool ? 'brand' as const : 'slate' as const }
}
export const fmtTime = (ts?: number) => { if (!ts) return '—'; const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
export const useName = () => { const { s } = useApp(); return (id?: string) => s.members.find(m => m.id === id)?.name ?? '已退出成员' }

/** 导出 CSV（带 BOM，Excel 直接打开不乱码） */
export function exportCsv(s: State, rows: Expense[]) {
  const name = (id?: string) => s.members.find(m => m.id === id)?.name ?? ''
  const head = ['时间', '类型', '事项', '类别', '金额', '付款方式', '付款/经手人', '收款/分摊人', '人均', '记账人', '用途说明', '状态', '作废原因']
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = rows.map(e => {
    const k = kindMeta(e)
    const isFlow = e.kind === 'deposit' || e.kind === 'handover' || e.kind === 'transfer'
    return [e.ts ? new Date(e.ts).toLocaleString('zh-CN') : '', k.label, e.title, isFlow ? '' : e.category, e.amount.toFixed(2), isFlow ? '' : e.fromPool ? '资金池' : '个人垫付', name(e.payerId), e.participants.map(name).join('、'), isFlow ? '' : r2(e.amount / e.participants.length).toFixed(2), name(e.createdBy), e.note ?? '', e.voided ? '已作废' : '有效', e.voided?.reason ?? ''].map(esc).join(',')
  })
  const blob = new Blob(['﻿' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${s.trip.name}-账本流水.csv`; a.click(); URL.revokeObjectURL(a.href)
  track('ledger_export', { rows: rows.length })
}

/* ---------- 单笔追溯详情 ---------- */
export function TxnSheet({ e, onClose }: { e: Expense | null; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const name = useName()
  const [voiding, setVoiding] = useState(false)
  const [reason, setReason] = useState('')
  if (!e) return null
  const k = kindMeta(e), hops = traceOf(s, e)
  const isSpendRow = !e.kind || e.kind === 'expense'
  return (
    <Sheet open onClose={() => { setVoiding(false); setReason(''); onClose() }} title="流水详情" wide footer={!e.voided && (voiding
      ? <><Button variant="secondary" size="lg" onClick={() => setVoiding(false)}>取消</Button><Button variant="danger" size="lg" className="flex-1" disabled={!reason.trim()} onClick={() => { up(x => { const y = x.expenses.find(z => z.id === e.id)!; y.voided = { by: x.currentId, ts: Date.now(), reason: reason.trim() }; log(x, 'expense', `作废了「${e.title}」${yuan(e.amount)}：${reason.trim()}`) }); track('ledger_void'); toast('已作废，记录保留可追溯'); setVoiding(false); setReason(''); onClose() }}>确认作废</Button></>
      : <Button variant="secondary" size="lg" className="w-full" onClick={() => setVoiding(true)}><Ban size={15} />作废这笔</Button>)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><Badge tone={k.tone}>{k.label}</Badge>{e.voided ? <Badge tone="rose">已作废</Badge> : <Badge tone="green">有效</Badge>}</div>
          <div className="mt-2 text-lg font-semibold text-ink">{e.title}</div>
          <div className="text-[12px] text-muted">流水号 {e.id.toUpperCase()} · {fmtTime(e.ts)}</div>
        </div>
        <div className={cx('num text-2xl font-semibold tracking-tight', e.voided ? 'text-slate-400 line-through' : 'text-ink')}>{yuan(e.amount)}</div>
      </div>

      {e.voided && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2.5 text-[13px] text-rose-800">由 <b>{name(e.voided.by)}</b> 于 {fmtTime(e.voided.ts)} 作废 · 原因：{e.voided.reason}</div>}

      <div className="mt-5 text-[13px] font-semibold text-ink">资金链路</div>
      <ol className="relative mt-3 space-y-0">
        {hops.map((h, i) => (
          <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
            {i < hops.length - 1 && <span className="absolute left-[9px] top-5 h-full w-px bg-line" />}
            <span className="relative z-10 mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border-2 border-white bg-ink text-white"><CircleDot size={10} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-[12px] font-medium text-muted">{h.role}</span>{h.who && <span className="text-[13px] font-semibold text-ink">{h.who}</span>}{h.amount != null && <span className="num text-[13px] font-medium text-ink">{yuan(h.amount)}</span>}</div>
              <div className="text-[13px] text-slate-600">{h.text}</div>
            </div>
          </li>
        ))}
      </ol>

      {isSpendRow && (
        <>
          <div className="mt-5 text-[13px] font-semibold text-ink">分摊明细</div>
          <div className="mt-2 overflow-hidden rounded-xl border border-line">
            <table className="w-full"><thead className="bg-slate-50"><tr><th className={th}>成员</th><th className={cx(th, 'text-right')}>应摊</th></tr></thead>
              <tbody className="divide-y divide-line">{e.participants.map((p, i) => { const m = s.members.find(x => x.id === p); const base = Math.floor(e.amount * 100 / e.participants.length), rem = Math.round(e.amount * 100) - base * e.participants.length; return (
                <tr key={p}><td className={td}><span className="flex items-center gap-2">{m && <Avatar m={m} size={20} />}{name(p)}</span></td><td className={cx(td, 'num text-right')}>{yuan((base + (i < rem ? 1 : 0)) / 100)}</td></tr>
              ) })}</tbody></table>
          </div>
        </>
      )}

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] sm:grid-cols-3">
        <Meta k="记账人" v={name(e.createdBy)} /><Meta k="记账时间" v={fmtTime(e.ts)} />
        <Meta k="行程日" v={e.day == null ? '—' : e.day < 0 ? '行前' : `Day ${e.day + 1}`} />
        {isSpendRow && <Meta k="付款方式" v={e.fromPool ? `资金池（经手：${name(e.payerId)}）` : `个人垫付（${name(e.payerId)}）`} />}
        <Meta k="用途说明" v={e.note || '—'} wide />
      </div>

      <div className="mt-5 flex items-center gap-2 text-[12px] font-semibold text-ink"><FileClock size={14} className="text-slate-400" />操作记录</div>
      <ul className="mt-2 space-y-1.5 text-[12px] text-slate-600">
        <li>{fmtTime(e.ts)} · {name(e.createdBy)} 创建</li>
        {e.voided && <li>{fmtTime(e.voided.ts)} · {name(e.voided.by)} 作废（{e.voided.reason}）</li>}
      </ul>
      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted"><ShieldCheck size={13} />流水只可作废、不可删除；作废记录保留在对账单中，全员可见。</p>

      {voiding && (
        <div className="mt-4">
          <Field label="作废原因（必填，全员可见）"><input autoFocus className={inputCls} value={reason} onChange={ev => setReason(ev.target.value)} placeholder="如：重复记账 / 金额记错 / 实际未发生" /></Field>
          <div className="mt-2 flex flex-wrap gap-1.5">{['重复记账', '金额记错', '实际未发生', '已改为个人承担'].map(r => <button key={r} onClick={() => setReason(r)} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-slate-600 hover:bg-slate-50">{r}</button>)}</div>
        </div>
      )}
    </Sheet>
  )
}
const Meta = ({ k, v, wide }: { k: string; v: string; wide?: boolean }) => <div className={cx(wide && 'col-span-2 sm:col-span-3')}><div className="text-[12px] text-muted">{k}</div><div className="mt-0.5 text-ink">{v}</div></div>

/* ---------- 记一笔 ---------- */
export function AddExpense({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const poolOn = !!s.pool?.enabled
  const held = holders(s)
  const defHandler = Object.entries(held).sort((a, b) => b[1] - a[1])[0]?.[0] ?? s.pool?.keeperId ?? s.currentId
  const blank = () => ({ title: '', amount: '', category: '餐饮', payerId: s.currentId, handlerId: defHandler, participants: s.members.map(m => m.id), fromPool: poolOn, day: 0, note: '' })
  const [f, setF] = useState(blank)
  const [was, setWas] = useState(false)
  if (open && !was) { setWas(true); setF(blank()) }
  if (!open && was) setWas(false)
  const amt = +f.amount
  const ok = f.title.trim() && amt > 0 && f.participants.length > 0
  const allOn = f.participants.length === s.members.length
  const pool = f.fromPool && poolOn
  const name = (id: string) => s.members.find(m => m.id === id)?.name
  return (
    <Sheet open={open} onClose={onClose} title="记一笔" footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={!ok} onClick={() => {
      const payer = pool ? f.handlerId : f.payerId
      track('expense_add', { category: f.category, participants: f.participants.length, fromPool: pool })
      up(x => { x.expenses.unshift({ id: 'e' + uid(), title: f.title.trim(), amount: r2(amt), category: f.category, payerId: payer, participants: x.members.filter(m => f.participants.includes(m.id)).map(m => m.id), kind: 'expense', fromPool: pool, day: f.day, ts: Date.now(), createdBy: x.currentId, note: f.note.trim() || undefined }); log(x, 'expense', `${pool ? `用资金池（${name(payer)} 经手）支付` : '记了一笔'}「${f.title.trim()}」${yuan(r2(amt))}`) })
      toast('已记账'); onClose()
    }}>保存{ok ? ` · 人均 ${yuan(r2(amt / f.participants.length))}` : ''}</Button></>}>
      <div className="space-y-4">
        <div className="flex items-baseline gap-2 rounded-2xl border border-line px-4 py-3"><span className="text-2xl font-semibold text-muted">¥</span><input autoFocus type="number" inputMode="decimal" min={0} step="0.01" aria-label="金额" placeholder="0.00" className="num w-full bg-transparent text-3xl font-semibold text-ink outline-none placeholder:text-slate-300" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="事项" className="col-span-2"><input className={inputCls} value={f.title} placeholder="如：晚饭火锅" onChange={e => setF({ ...f, title: e.target.value })} /></Field>
          <div className="col-span-2">
            <div className="mb-1.5 text-[13px] font-medium text-slate-700">类别</div>
            <div className="grid grid-cols-6 gap-1.5">{CATS.map(c => <button key={c.k} onClick={() => setF({ ...f, category: c.k })} className={cx('flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] transition', f.category === c.k ? 'border-ink bg-slate-50 text-ink' : 'border-line text-slate-500 hover:bg-slate-50')}><c.icon size={16} />{c.k}</button>)}</div>
          </div>
          {poolOn && <Field label="付款方式" className="col-span-2"><Segmented className="w-full" value={pool ? 'pool' : 'me'} onChange={v => setF({ ...f, fromPool: v === 'pool' })} items={[{ value: 'pool', label: '用资金池付' }, { value: 'me', label: '个人垫付' }]} /></Field>}
          {pool
            ? <Field label="经手人（谁用池款付的）" hint="池款在谁手里，就选谁"><select className={inputCls} value={f.handlerId} onChange={e => setF({ ...f, handlerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}{held[m.id] ? `（代管 ¥${held[m.id]}）` : ''}</option>)}</select></Field>
            : <Field label="垫付人"><select className={inputCls} value={f.payerId} onChange={e => setF({ ...f, payerId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}{m.id === s.currentId ? '（我）' : ''}</option>)}</select></Field>}
          <Field label="哪一天"><select className={inputCls} value={f.day} onChange={e => setF({ ...f, day: +e.target.value })}><option value={-1}>行前</option>{Array.from({ length: d.days }).map((_, i) => <option key={i} value={i}>Day {i + 1} · {mmdd(addDays(start, i))}</option>)}</select></Field>
          <Field label="用途说明（选填，便于追溯）" className="col-span-2"><input className={inputCls} value={f.note} placeholder="如：8 人包间，小票已发群" onChange={e => setF({ ...f, note: e.target.value })} /></Field>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-slate-700"><span>分摊成员（{f.participants.length}/{s.members.length}）</span><button className="text-[12px] text-brand-700" onClick={() => setF({ ...f, participants: allOn ? [] : s.members.map(m => m.id) })}>{allOn ? '清空' : '全选'}</button></div>
          <div className="flex flex-wrap gap-1.5">{s.members.map(m => { const on = f.participants.includes(m.id); return (
            <button key={m.id} onClick={() => setF({ ...f, participants: on ? f.participants.filter(x => x !== m.id) : [...f.participants, m.id] })} className={cx('flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[12px] transition', on ? 'border-ink bg-slate-50 text-ink' : 'border-line text-slate-400')}>
              <span className={cx(!on && 'opacity-40 grayscale')}><Avatar m={m} size={22} /></span>{m.name}
            </button>) })}</div>
        </div>
      </div>
    </Sheet>
  )
}

/* ---------- 资金池划拨 ---------- */
export function HandoverSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const held = holders(s)
  const from0 = Object.entries(held).sort((a, b) => b[1] - a[1])[0]?.[0] ?? s.pool?.keeperId ?? s.currentId
  const [f, setF] = useState({ from: from0, to: s.members.find(m => m.id !== from0)?.id ?? '', amount: '', note: '' })
  const [was, setWas] = useState(false)
  if (open && !was) { setWas(true); setF({ from: from0, to: s.members.find(m => m.id !== from0)?.id ?? '', amount: '', note: '' }) }
  if (!open && was) setWas(false)
  const amt = +f.amount, avail = held[f.from] ?? 0
  const ok = amt > 0 && f.from !== f.to && f.note.trim() && amt <= avail + 0.001
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? ''
  return (
    <Sheet open={open} onClose={onClose} title="资金池划拨" footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={!ok} onClick={() => {
      up(x => { x.expenses.unshift({ id: 'h' + uid(), title: `划拨：${f.note.trim()}`, payerId: f.from, amount: r2(amt), category: '资金池', participants: [f.to], kind: 'handover', ts: Date.now(), createdBy: x.currentId, note: f.note.trim() }); log(x, 'expense', `资金池划拨 ${name(f.from)} → ${name(f.to)} ${yuan(r2(amt))}：${f.note.trim()}`) })
      track('pool_handover'); toast('已记录划拨'); onClose()
    }}>确认划拨</Button></>}>
      <p className="mb-4 text-[13px] text-muted">当池款需要交给别人代付（如包车、门票由某人对接）时记录划拨。钱仍属于资金池，只是换人保管，不影响任何人的分摊。</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="从谁手里划出"><select className={inputCls} value={f.from} onChange={e => setF({ ...f, from: e.target.value })}>{s.members.filter(m => (held[m.id] ?? 0) > 0).map(m => <option key={m.id} value={m.id}>{m.name}（代管 ¥{held[m.id]}）</option>)}</select></Field>
        <Field label="交给谁"><select className={inputCls} value={f.to} onChange={e => setF({ ...f, to: e.target.value })}>{s.members.filter(m => m.id !== f.from).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
        <Field label="金额" className="col-span-2" hint={amt > avail ? `超出可划拨余额 ¥${avail}` : `可划拨 ¥${avail}`}><input type="number" inputMode="decimal" className={inputCls} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="用途（必填）" className="col-span-2"><input className={inputCls} value={f.note} placeholder="如：孙悦对接包车司机，预付车费" onChange={e => setF({ ...f, note: e.target.value })} /></Field>
      </div>
    </Sheet>
  )
}
