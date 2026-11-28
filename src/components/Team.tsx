import { useState } from 'react'
import { Copy, Check, UserPlus, Pencil, PlusCircle, Crown, Link2, CircleCheck, Clock } from 'lucide-react'
import type { Member, State } from '../types'
import { Avatar, Badge, Btn, Card, Field, H2, inputCls } from './ui'
import { copyText, uid } from '../store'
import { DESTS, makeItems, START } from '../data/mock'
import { mmdd } from '../utils/date'
import { shareLink } from '../utils/share'
import { track } from '../utils/track'
import Progress from './Progress'
import type { TabId } from '../utils/progress'

type Props = { s: State; up: (fn: (d: State) => void) => void; replace: (s: State) => void; goto: (t: TabId) => void }
const COLORS = ['#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#f97316', '#3b82f6', '#ef4444', '#14b8a6', '#a855f7']

function MemberForm({ init, onSave, onCancel, label }: { init?: Member; onSave: (m: { name: string; budgetMin: number; budgetMax: number; start: string; end: string }) => void; onCancel: () => void; label: string }) {
  const [f, setF] = useState({ name: init?.name ?? '', budgetMin: init?.budgetMin ?? 1500, budgetMax: init?.budgetMax ?? 2500, start: init?.ranges[0]?.[0] ?? '2027-06-22', end: init?.ranges[0]?.[1] ?? '2027-07-02' })
  const bad = !f.name.trim() || f.budgetMin > f.budgetMax || f.start > f.end
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
      {!init && <div className="col-span-2"><Field label="姓名"><input className={inputCls} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="你的名字" /></Field></div>}
      <Field label="预算下限 ¥"><input type="number" className={inputCls} value={f.budgetMin} onChange={e => setF({ ...f, budgetMin: +e.target.value })} /></Field>
      <Field label="预算上限 ¥"><input type="number" className={inputCls} value={f.budgetMax} onChange={e => setF({ ...f, budgetMax: +e.target.value })} /></Field>
      <Field label="可出行开始"><input type="date" className={inputCls} value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></Field>
      <Field label="可出行结束"><input type="date" className={inputCls} value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></Field>
      <div className="col-span-2 flex gap-2"><Btn disabled={bad} onClick={() => onSave(f)}>{label}</Btn><Btn kind="ghost" onClick={onCancel}>取消</Btn></div>
    </div>
  )
}

export default function Team({ s, up, replace, goto }: Props) {
  const [copied, setCopied] = useState<'' | 'invite' | 'link'>('')
  const [joining, setJoining] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [editTrip, setEditTrip] = useState(false)
  const [creating, setCreating] = useState(false)
  const t = s.trip
  const full = s.members.length >= t.maxMembers
  const me = s.members.find(m => m.id === s.currentId)
  const invite = `🎓 毕业旅行拼团｜${t.name}\n从${t.origin}出发，报名截止 ${t.deadline}，目前 ${s.members.length}/${t.maxMembers} 人。\n点开链接选「我是新成员」，填一下预算和可出行时间，一起把行程定下来！（邀请码 ${t.inviteCode}）\n${shareLink(s)}`
  const doCopy = async (kind: 'invite' | 'link') => {
    if (await copyText(kind === 'invite' ? invite : shareLink(s))) { track(kind === 'invite' ? 'invite_copy' : 'share_link_copy'); setCopied(kind); setTimeout(() => setCopied(''), 1800) }
  }
  const [tf, setTf] = useState({ name: t.name, origin: t.origin, maxMembers: t.maxMembers, deadline: t.deadline })
  const [leader, setLeader] = useState('')

  return (
    <div className="space-y-4">
      <Progress s={s} goto={goto} />
      <Card className="bg-gradient-to-br from-cyan-500 to-sky-500 !text-white !ring-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs opacity-80">旅行团</div>
            <h2 className="break-words text-xl font-bold">{t.name}</h2>
            <p className="mt-1 text-sm opacity-90">📍 {t.origin}出发 · 👥 {s.members.length}/{t.maxMembers} 人 · ⏰ 截止 {t.deadline}</p>
          </div>
          <Badge tone={full ? 'rose' : 'green'}>{full ? '已满员' : '报名中'}</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn kind="ghost" onClick={() => { setTf({ name: t.name, origin: t.origin, maxMembers: t.maxMembers, deadline: t.deadline }); setEditTrip(!editTrip); setCreating(false) }}><Pencil size={14} />编辑团信息</Btn>
          <Btn kind="ghost" onClick={() => { setCreating(!creating); setEditTrip(false); setTf({ name: '', origin: '', maxMembers: 8, deadline: '2027-05-31' }) }}><PlusCircle size={14} />新建旅行团</Btn>
        </div>
        {(editTrip || creating) && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-white/95 p-3 text-slate-800">
            <div className="col-span-2"><Field label="团名"><input className={inputCls} value={tf.name} onChange={e => setTf({ ...tf, name: e.target.value })} /></Field></div>
            <Field label="出发城市"><input className={inputCls} value={tf.origin} onChange={e => setTf({ ...tf, origin: e.target.value })} /></Field>
            <Field label="人数上限"><input type="number" min={2} className={inputCls} value={tf.maxMembers} onChange={e => setTf({ ...tf, maxMembers: +e.target.value })} /></Field>
            <div className="col-span-2"><Field label="截止报名日期"><input type="date" className={inputCls} value={tf.deadline} onChange={e => setTf({ ...tf, deadline: e.target.value })} /></Field></div>
            {creating && <div className="col-span-2"><Field label="团长姓名"><input className={inputCls} value={leader} onChange={e => setLeader(e.target.value)} placeholder="你的名字" /></Field></div>}
            <div className="col-span-2 flex gap-2">
              <Btn disabled={!tf.name.trim() || !tf.origin.trim() || tf.maxMembers < 2 || (creating && !leader.trim())} onClick={() => {
                if (creating) {
                  const id = uid()
                  replace({ trip: { ...tf, inviteCode: 'GRAD-' + uid().toUpperCase().slice(0, 4) }, members: [{ id, name: leader.trim(), role: 'leader', budgetMin: 1500, budgetMax: 2500, ranges: [['2027-06-22', '2027-07-02']], color: COLORS[0] }], votes: {}, destId: DESTS[0].id, startDate: START, items: makeItems(DESTS[0].id), expenses: [], currentId: id, locked: null }); track('trip_create', { maxMembers: tf.maxMembers })
                  setCreating(false); setLeader('')
                } else { up(d => { d.trip.name = tf.name; d.trip.origin = tf.origin; d.trip.maxMembers = Math.max(tf.maxMembers, d.members.length); d.trip.deadline = tf.deadline }); setEditTrip(false) }
              }}>{creating ? '创建（将清空当前数据）' : '保存'}</Btn>
              <Btn kind="ghost" onClick={() => { setEditTrip(false); setCreating(false) }}>取消</Btn>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <H2 icon={<UserPlus size={18} />} title="邀请同学加入" sub="链接里带着整个团的数据，同学在自己手机上打开即可加入；有更新时重新分享最新链接" />
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600 whitespace-pre-wrap break-words">{invite.split('\n').slice(0, -1).join('\n')}
          <div className="mt-1 truncate text-cyan-600">🔗 {location.host}/#t=…（{s.trip.name} 专属链接，复制时自动附上）</div></div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="amber">邀请码 {t.inviteCode}</Badge>
          <Btn onClick={() => doCopy('invite')}>{copied === 'invite' ? <Check size={14} /> : <Copy size={14} />}{copied === 'invite' ? '已复制' : '复制邀请文案'}</Btn>
          <Btn kind="ghost" onClick={() => doCopy('link')}>{copied === 'link' ? <Check size={14} /> : <Link2 size={14} />}{copied === 'link' ? '已复制' : '仅复制链接'}</Btn>
          <Btn kind="ghost" disabled={full} onClick={() => setJoining(!joining)}><UserPlus size={14} />在本机模拟加入</Btn>
        </div>
        {joining && <MemberForm label="确认加入" onCancel={() => setJoining(false)} onSave={f => {
          const id = uid()
          up(d => { d.members.push({ id, name: f.name.trim(), role: 'member', budgetMin: f.budgetMin, budgetMax: f.budgetMax, ranges: [[f.start, f.end]], color: COLORS[d.members.length % COLORS.length] }); d.currentId = id }); track('member_join', { source: 'manual' })
          setJoining(false)
        }} />}
      </Card>

      <div>
        <H2 icon={<Crown size={18} />} title={`成员（${s.members.length}）`} sub={me ? `当前身份：${me.name}，可点自己卡片上的「修改」更新预算与时间` : ''} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {s.members.map(m => {
            const voted = (s.votes[m.id] ?? []).map(id => DESTS.find(d => d.id === id)?.name).filter(Boolean)
            const mine = m.id === s.currentId
            return (
              <Card key={m.id} className={mine ? '!ring-2 !ring-cyan-400' : ''}>
                <div className="flex items-center gap-3">
                  <Avatar m={m} size={40} />
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">{m.name}
                    {m.role === 'leader' ? <Badge tone="amber">团长</Badge> : <Badge tone="slate">成员</Badge>}{mine && <Badge>我</Badge>}</div>
                    <div className="mt-0.5 text-xs">{!s.locked ? <span className="text-slate-400">待定案</span> : m.confirmed ? <span className="inline-flex items-center gap-1 text-emerald-600"><CircleCheck size={12} />已确认参加</span> : <span className="inline-flex items-center gap-1 text-amber-600"><Clock size={12} />待确认</span>}</div></div>
                  {mine && <Btn kind="ghost" onClick={() => setEditing(editing === m.id ? null : m.id)}><Pencil size={13} />修改</Btn>}
                </div>
                <dl className="mt-3 space-y-1 text-sm text-slate-600">
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-400">预算</dt><dd>¥{m.budgetMin} – ¥{m.budgetMax}</dd></div>
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-400">可出行</dt><dd>{m.ranges.map(r => `${mmdd(r[0])} – ${mmdd(r[1])}`).join('，')}</dd></div>
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-400">意向</dt><dd className="flex flex-wrap gap-1">{voted.length ? voted.map(v => <Badge key={v}>{v}</Badge>) : <span className="text-slate-400">尚未投票</span>}</dd></div>
                </dl>
                {mine && s.locked && (
                  <Btn kind={m.confirmed ? 'ghost' : 'primary'} className="mt-3 w-full" onClick={() => { up(d => { const x = d.members.find(y => y.id === m.id)!; x.confirmed = !x.confirmed }); track('rsvp', { confirmed: !m.confirmed }) }}>
                    {m.confirmed ? '取消确认' : '✋ 我确认参加'}
                  </Btn>
                )}
                {editing === m.id && <MemberForm init={m} label="保存" onCancel={() => setEditing(null)} onSave={f => { up(d => { const x = d.members.find(y => y.id === m.id)!; x.budgetMin = f.budgetMin; x.budgetMax = f.budgetMax; x.ranges = [[f.start, f.end]] }); setEditing(null) }} />}
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
