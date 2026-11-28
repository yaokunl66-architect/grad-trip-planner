import { useState } from 'react'
import { UserPlus, ShieldCheck, MapPin } from 'lucide-react'
import type { State } from '../types'
import { Avatar, AvatarStack, Badge, Button, Field, inputCls, cx } from './ui'
import { CITIES, dest } from '../data/destinations'
import { COLORS } from '../data/mock'
import { addDays, mmdd } from '../utils/date'
import { uid } from '../store'
import Cover from './Cover'

/** 分享链接落地页：先看懂「谁的什么团」，再选身份或加入 */
export default function JoinSheet({ shared, onDone, onCancel }: { shared: State; onDone: (s: State, source: 'existing' | 'new') => void; onCancel: () => void }) {
  const [mode, setMode] = useState<'pick' | 'new'>('pick')
  const [f, setF] = useState({ name: '', originId: shared.trip.originId, budgetMin: 2000, budgetMax: 3500, start: '2027-06-22', end: '2027-07-02' })
  const leader = shared.members.find(m => m.role === 'leader')
  const d = dest(shared.locked?.destId ?? shared.destId)
  const full = shared.members.length >= shared.trip.maxMembers
  const dup = shared.members.some(m => m.name === f.name.trim())
  const bad = !f.name.trim() || dup || f.budgetMin > f.budgetMax || f.start > f.end

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="anim-fade absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
      <div className="anim-rise relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-pop sm:rounded-3xl">
        <Cover d={d} className="h-36 shrink-0">
          <div className="flex h-full flex-col justify-end p-5 text-white">
            <div className="text-[12px] font-medium opacity-90">{leader?.name ?? '团长'} 邀请你加入</div>
            <div className="mt-0.5 text-lg font-semibold leading-snug">{shared.trip.name}</div>
          </div>
        </Cover>
        <div className="overflow-y-auto p-5">
          <div className="flex flex-wrap items-center gap-2">
            <AvatarStack members={shared.members} size={26} max={7} />
            <span className="text-[13px] text-muted">{shared.members.length}/{shared.trip.maxMembers} 人</span>
            {shared.locked ? <Badge tone="green"><MapPin size={12} />{d.name} {mmdd(shared.locked.startDate)}–{mmdd(addDays(shared.locked.startDate, d.days - 1))}</Badge> : <Badge tone="amber">目的地投票中</Badge>}
          </div>

          {mode === 'pick' ? (
            <>
              <div className="mt-5 text-sm font-semibold text-ink">你是谁？</div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {shared.members.map(m => (
                  <button key={m.id} onClick={() => onDone({ ...shared, currentId: m.id }, 'existing')} className="flex flex-col items-center gap-1.5 rounded-xl border border-line px-1 py-2.5 transition hover:border-brand-300 hover:bg-brand-50">
                    <Avatar m={m} size={34} /><span className="w-full truncate px-1 text-[12px] text-slate-700">{m.name}</span>
                  </button>
                ))}
              </div>
              <Button size="lg" className="mt-4 w-full" disabled={full} onClick={() => setMode('new')}><UserPlus size={16} />{full ? '已满员' : '我是新成员，加入这个团'}</Button>
            </>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Field label="你的名字" className="col-span-2" hint={dup ? '团里已有同名成员' : undefined}><input autoFocus className={cx(inputCls, dup && 'border-rose-300')} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="同学认得出的名字" /></Field>
              <Field label="从哪里出发" className="col-span-2" hint="用于计算你的往返交通费"><select className={inputCls} value={f.originId} onChange={e => setF({ ...f, originId: e.target.value })}>{CITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="预算下限（元）"><input type="number" inputMode="numeric" className={inputCls} value={f.budgetMin} onChange={e => setF({ ...f, budgetMin: +e.target.value })} /></Field>
              <Field label="预算上限（元）"><input type="number" inputMode="numeric" className={inputCls} value={f.budgetMax} onChange={e => setF({ ...f, budgetMax: +e.target.value })} /></Field>
              <Field label="最早可出发"><input type="date" className={inputCls} value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></Field>
              <Field label="最晚需返回"><input type="date" className={inputCls} value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></Field>
              <div className="col-span-2 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[12px] text-muted"><ShieldCheck size={16} className="mt-px shrink-0 text-brand-600" />你的预算只用于计算全团的共同区间，其他成员看不到你的具体数字。</div>
              <div className="col-span-2 flex gap-2">
                <Button variant="secondary" size="lg" onClick={() => setMode('pick')}>返回</Button>
                <Button size="lg" className="flex-1" disabled={bad} onClick={() => {
                  const id = uid()
                  onDone({ ...shared, members: [...shared.members, { id, name: f.name.trim(), role: 'member', budgetMin: f.budgetMin, budgetMax: f.budgetMax, ranges: [[f.start, f.end]], color: COLORS[shared.members.length % COLORS.length], originId: f.originId }], currentId: id, activity: [{ id: uid(), ts: Date.now(), actorId: id, kind: 'join', text: '加入了旅行团' }, ...shared.activity] }, 'new')
                }}>加入并去投票</Button>
              </div>
            </div>
          )}
          <button onClick={onCancel} className="mt-4 w-full text-center text-[13px] text-muted hover:text-ink">暂不加入</button>
        </div>
      </div>
    </div>
  )
}
