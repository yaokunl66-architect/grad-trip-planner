import { useState } from 'react'
import { GraduationCap, UserPlus } from 'lucide-react'
import type { State } from '../types'
import { Avatar, Btn, Field, inputCls } from './ui'
import { DESTS } from '../data/mock'
import { mmdd } from '../utils/date'
import { uid } from '../store'

const COLORS = ['#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#f97316', '#3b82f6', '#ef4444', '#14b8a6', '#a855f7']

/** 打开分享链接后的落地页：先让用户看懂这是什么团，再选身份或加入 */
export default function JoinModal({ shared, onDone, onCancel }: { shared: State; onDone: (s: State, source: 'existing' | 'new') => void; onCancel: () => void }) {
  const [mode, setMode] = useState<'pick' | 'new'>('pick')
  const [f, setF] = useState({ name: '', budgetMin: 1500, budgetMax: 2500, start: '2027-06-22', end: '2027-07-02' })
  const leader = shared.members.find(m => m.role === 'leader')
  const dest = DESTS.find(d => d.id === shared.locked?.destId)
  const full = shared.members.length >= shared.trip.maxMembers
  const bad = !f.name.trim() || f.budgetMin > f.budgetMax || f.start > f.end || shared.members.some(m => m.name === f.name.trim())

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
        <div className="flex items-center gap-2 text-cyan-600"><GraduationCap size={22} /><span className="text-sm font-semibold">毕业旅行拼团邀请</span></div>
        <h2 className="mt-2 text-xl font-bold text-slate-800">{shared.trip.name}</h2>
        <p className="mt-1 text-sm text-slate-500">{leader?.name ?? '团长'} 邀请你 · 从{shared.trip.origin}出发 · {shared.members.length}/{shared.trip.maxMembers} 人{dest && shared.locked ? ` · 已定 ${dest.emoji}${dest.name} ${mmdd(shared.locked.startDate)} 出发` : ' · 目的地投票中'}</p>
        <div className="mt-3 flex -space-x-1.5">{shared.members.slice(0, 10).map(m => <Avatar key={m.id} m={m} size={28} />)}</div>

        {mode === 'pick' ? (
          <>
            <div className="mt-4 text-sm font-medium text-slate-700">你是谁？</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {shared.members.map(m => (
                <button key={m.id} onClick={() => onDone({ ...shared, currentId: m.id }, 'existing')} className="flex flex-col items-center gap-1 rounded-xl p-2 ring-1 ring-slate-200 hover:bg-cyan-50 hover:ring-cyan-300">
                  <Avatar m={m} size={32} /><span className="w-full truncate text-xs text-slate-700">{m.name}</span>
                </button>
              ))}
            </div>
            <Btn className="mt-3 w-full" disabled={full} onClick={() => setMode('new')}><UserPlus size={14} />{full ? '已满员' : '我是新成员，加入这个团'}</Btn>
          </>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="col-span-2"><Field label="你的名字"><input autoFocus className={inputCls} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="团里同学认得出的名字" /></Field></div>
            <Field label="预算下限 ¥"><input type="number" className={inputCls} value={f.budgetMin} onChange={e => setF({ ...f, budgetMin: +e.target.value })} /></Field>
            <Field label="预算上限 ¥"><input type="number" className={inputCls} value={f.budgetMax} onChange={e => setF({ ...f, budgetMax: +e.target.value })} /></Field>
            <Field label="最早可出发"><input type="date" className={inputCls} value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></Field>
            <Field label="最晚需返回"><input type="date" className={inputCls} value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></Field>
            <p className="col-span-2 text-xs text-slate-400">🔒 你的预算只用于计算团队共同区间，不会单独展示给群聊。</p>
            <div className="col-span-2 flex gap-2">
              <Btn disabled={bad} className="flex-1" onClick={() => {
                const id = uid()
                onDone({ ...shared, members: [...shared.members, { id, name: f.name.trim(), role: 'member', budgetMin: f.budgetMin, budgetMax: f.budgetMax, ranges: [[f.start, f.end]], color: COLORS[shared.members.length % COLORS.length] }], currentId: id }, 'new')
              }}>加入并去投票</Btn>
              <Btn kind="ghost" onClick={() => setMode('pick')}>返回</Btn>
            </div>
          </div>
        )}
        <button onClick={onCancel} className="mt-4 w-full text-center text-xs text-slate-400 hover:text-slate-600">暂不加入，继续看我本机的团</button>
      </div>
    </div>
  )
}
