import { useState } from 'react'
import { UserPlus, Link2, Copy, BellRing, Pencil, CircleCheck, Clock, PlusCircle, QrCode, Vote } from 'lucide-react'
import { useApp, copyText, log, uid } from '../store'
import { Card, CardHead, Button, Badge, Avatar, PageHead, Sheet, Field, inputCls, useToast, cx } from '../components/ui'
import { CITIES, city, dest } from '../data/destinations'
import { DEFAULT_TASKS, makeItems, START, COLORS } from '../data/mock'
import { inviteText, reminderText, shareLink } from '../utils/share'
import { mmdd } from '../utils/date'
import { track } from '../utils/track'

export default function Team() {
  const { s, up, replace } = useApp()
  const toast = useToast()
  const [editTrip, setEditTrip] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editMe, setEditMe] = useState(false)
  const me = s.members.find(m => m.id === s.currentId)!
  const isLeader = me.role === 'leader'
  const pend = s.locked ? s.members.filter(m => !m.confirmed) : s.members.filter(m => !(s.votes[m.id] ?? []).length)
  const copy = async (t: string, msg: string, ev: string) => { if (await copyText(t)) { track(ev); toast(msg) } }

  return (
    <div>
      <PageHead title="成员" sub={`${s.members.length}/${s.trip.maxMembers} 人 · 报名截止 ${s.trip.deadline}`}
        action={isLeader && <><Button variant="secondary" onClick={() => setEditTrip(true)}><Pencil size={15} />团信息</Button><Button variant="secondary" onClick={() => setCreating(true)}><PlusCircle size={15} />新建团</Button></>} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card pad={false}>
            <ul className="divide-y divide-line">
              {s.members.map(m => {
                const voted = (s.votes[m.id] ?? []).map(id => dest(id).name)
                const mine = m.id === s.currentId
                return (
                  <li key={m.id} className={cx('flex items-start gap-3 px-4 py-3.5 sm:px-5', mine && 'bg-brand-50/40')}>
                    <Avatar m={m} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">{m.name}{m.role === 'leader' && <Badge tone="amber">团长</Badge>}{mine && <Badge tone="brand">我</Badge>}</div>
                      <div className="mt-0.5 truncate text-[12px] text-muted">{city(m.originId).name}出发 · 空闲 {m.ranges.map(r => `${mmdd(r[0])}–${mmdd(r[1])}`).join('、')}{mine ? ` · 预算 ¥${m.budgetMin}–${m.budgetMax}` : ''}</div>
                      {mine && (
                        <div className="mt-2 flex gap-1.5">
                          {s.locked && <Button size="sm" variant={m.confirmed ? 'secondary' : 'primary'} onClick={() => { track('rsvp', { confirmed: !m.confirmed }); up(x => { const y = x.members.find(z => z.id === m.id)!; y.confirmed = !y.confirmed; log(x, 'rsvp', y.confirmed ? '确认参加' : '取消了确认') }) }}>{m.confirmed ? '取消确认' : '确认参加'}</Button>}
                          <Button size="sm" variant="secondary" onClick={() => setEditMe(true)}><Pencil size={13} />修改我的信息</Button>
                        </div>
                      )}
                      <div className="mt-1.5 flex flex-wrap gap-1">{voted.length ? voted.map(v => <Badge key={v} tone="slate">{v}</Badge>) : <Badge tone="rose"><Vote size={11} />未投票</Badge>}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      {!s.locked ? <span className="text-[12px] text-muted">待定案</span> : m.confirmed ? <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-600"><CircleCheck size={14} />已确认</span> : <span className="inline-flex items-center gap-1 text-[12px] font-medium text-amber-600"><Clock size={14} />待确认</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card>
            <CardHead icon={<UserPlus size={18} />} title="邀请同学" sub="链接里带着整个团的信息，同学在自己手机上打开即可加入" />
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm"><QrCode size={24} /></div><div><div className="text-[12px] text-muted">邀请码</div><div className="num text-xl font-semibold tracking-[0.2em] text-ink">{s.trip.inviteCode}</div></div></div>
              <p className="mt-3 line-clamp-3 whitespace-pre-line text-[12px] text-slate-600">{inviteText(s).split('\n').slice(0, -1).join('\n')}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button onClick={() => copy(inviteText(s), '邀请文案已复制，粘贴到微信群', 'invite_copy')}><Copy size={15} />复制邀请</Button>
              <Button variant="secondary" onClick={() => copy(shareLink(s), '链接已复制', 'share_link_copy')}><Link2 size={15} />仅复制链接</Button>
            </div>
          </Card>
          {pend.length > 0 && (
            <Card>
              <CardHead icon={<BellRing size={18} />} title={s.locked ? `${pend.length} 人待确认` : `${pend.length} 人未投票`} sub="一键生成 @ 提醒文案，发到群里" />
              <div className="mb-3 flex flex-wrap gap-1.5">{pend.map(m => <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 py-1 pl-1 pr-2.5 text-[12px] text-slate-700"><Avatar m={m} size={20} />{m.name}</span>)}</div>
              <Button variant="secondary" className="w-full" onClick={() => copy(reminderText(s), '提醒文案已复制', 'reminder_copy')}><BellRing size={15} />复制提醒文案</Button>
            </Card>
          )}
        </div>
      </div>

      <MeSheet open={editMe} onClose={() => setEditMe(false)} />
      <TripSheet open={editTrip || creating} creating={creating} onClose={() => { setEditTrip(false); setCreating(false) }} onSave={(f, leader) => {
        if (creating) {
          const id = uid()
          replace({ version: 3, trip: { name: f.name, originId: f.originId, maxMembers: f.maxMembers, deadline: f.deadline, inviteCode: uid().toUpperCase().slice(0, 6) }, members: [{ id, name: leader, role: 'leader', budgetMin: 2000, budgetMax: 3500, ranges: [['2027-06-22', '2027-07-02']], color: COLORS[0], originId: f.originId }], votes: {}, destId: 'chengdu', startDate: START, items: makeItems('chengdu'), expenses: [], currentId: id, locked: null, tasks: DEFAULT_TASKS(id), activity: [{ id: uid(), ts: Date.now(), actorId: id, kind: 'trip', text: `创建了「${f.name}」` }] })
          track('trip_create', { maxMembers: f.maxMembers }); toast('旅行团已创建，邀请同学吧')
        } else { up(x => { x.trip = { ...x.trip, ...f, maxMembers: Math.max(f.maxMembers, x.members.length) } }); toast('已保存') }
        setEditTrip(false); setCreating(false)
      }} />
    </div>
  )
}

function MeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const me = s.members.find(m => m.id === s.currentId)!
  const [f, setF] = useState({ originId: me.originId, budgetMin: me.budgetMin, budgetMax: me.budgetMax, start: me.ranges[0]?.[0] ?? '', end: me.ranges[0]?.[1] ?? '' })
  const [k, setK] = useState('')
  if (open && k !== me.id) { setK(me.id); setF({ originId: me.originId, budgetMin: me.budgetMin, budgetMax: me.budgetMax, start: me.ranges[0]?.[0] ?? '', end: me.ranges[0]?.[1] ?? '' }) }
  if (!open && k) setK('')
  const bad = f.budgetMin > f.budgetMax || !f.start || !f.end || f.start > f.end
  return (
    <Sheet open={open} onClose={onClose} title="我的出行信息" footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={bad} onClick={() => { up(x => { const m = x.members.find(y => y.id === me.id)!; m.originId = f.originId; m.budgetMin = f.budgetMin; m.budgetMax = f.budgetMax; m.ranges = [[f.start, f.end]] }); onClose() }}>保存</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="出发城市" className="col-span-2"><select className={inputCls} value={f.originId} onChange={e => setF({ ...f, originId: e.target.value })}>{CITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="预算下限"><input type="number" className={inputCls} value={f.budgetMin} onChange={e => setF({ ...f, budgetMin: +e.target.value })} /></Field>
        <Field label="预算上限"><input type="number" className={inputCls} value={f.budgetMax} onChange={e => setF({ ...f, budgetMax: +e.target.value })} /></Field>
        <Field label="最早可出发"><input type="date" className={inputCls} value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="最晚需返回"><input type="date" className={inputCls} value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></Field>
        <p className="col-span-2 text-[12px] text-muted">预算仅用于计算团队共同区间，其他人看不到具体数字。</p>
      </div>
    </Sheet>
  )
}

type TripForm = { name: string; originId: string; maxMembers: number; deadline: string }
function TripSheet({ open, creating, onClose, onSave }: { open: boolean; creating: boolean; onClose: () => void; onSave: (f: TripForm, leader: string) => void }) {
  const { s } = useApp()
  const init = (): TripForm => creating ? { name: '', originId: s.trip.originId, maxMembers: 8, deadline: '2027-05-31' } : { name: s.trip.name, originId: s.trip.originId, maxMembers: s.trip.maxMembers, deadline: s.trip.deadline }
  const [f, setF] = useState<TripForm>(init)
  const [leader, setLeader] = useState('')
  const [k, setK] = useState('')
  const key = open ? (creating ? 'c' : 'e') : ''
  if (key !== k) { setK(key); if (open) { setF(init()); setLeader('') } }
  const bad = !f.name.trim() || f.maxMembers < 2 || (creating && !leader.trim())
  return (
    <Sheet open={open} onClose={onClose} title={creating ? '新建旅行团' : '团信息'} footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={bad} onClick={() => onSave(f, leader.trim())}>{creating ? '创建' : '保存'}</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        {creating && <div className="col-span-2 rounded-xl border border-line bg-slate-50 p-3 text-[12px] text-slate-700">新建会替换本机当前的演示团（可随时「重置演示数据」恢复）。</div>}
        <Field label="团名" className="col-span-2"><input className={inputCls} value={f.name} placeholder="如：302 宿舍毕业旅行" onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        {creating && <Field label="你的名字（团长）" className="col-span-2"><input className={inputCls} value={leader} onChange={e => setLeader(e.target.value)} /></Field>}
        <Field label="主要出发城市"><select className={inputCls} value={f.originId} onChange={e => setF({ ...f, originId: e.target.value })}>{CITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="人数上限"><input type="number" min={2} className={inputCls} value={f.maxMembers} onChange={e => setF({ ...f, maxMembers: +e.target.value })} /></Field>
        <Field label="报名截止" className="col-span-2"><input type="date" className={inputCls} value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} /></Field>
      </div>
    </Sheet>
  )
}
