import { useState } from 'react'
import { Sparkles, Lock, Unlock, ThumbsUp, ChevronRight, CalendarDays, Wallet, Users, Scale, Check } from 'lucide-react'
import type { State } from '../types'
import { useApp, log } from '../store'
import { useNav } from '../nav'
import { Card, CardHead, Button, Badge, AvatarStack, Segmented, PageHead, Bar, yuan, useToast, cx } from '../components/ui'
import Cover from '../components/Cover'
import { DESTS, dest } from '../data/destinations'
import { makeItems } from '../data/mock'
import { scoreDests, type Scored } from '../utils/recommend'
import { span, heat, bestWindow, budgetOverlap } from '../utils/overlap'
import { addDays, mmdd, weekday } from '../utils/date'
import { track } from '../utils/track'

export function useDecision() {
  const { s, up } = useApp()
  const days = span(s.members)
  const ranked = scoreDests(s.members, s.votes, DESTS, days, s.startDate)
  const me = s.members.find(m => m.id === s.currentId)!
  const isLeader = me.role === 'leader'
  const lock = (destId: string, start: string, byRec: boolean) => {
    track('trip_lock', { dest: destId, byRecommendation: byRec })
    up(d => {
      if (d.destId !== destId || !d.items.length) d.items = makeItems(destId)
      d.destId = destId; d.startDate = start
      d.locked = { destId, startDate: start, byRecommendation: byRec }
      d.members.forEach(m => { m.confirmed = m.role === 'leader' })
      log(d, 'lock', `定案：${dest(destId).name} ${mmdd(start)}–${mmdd(addDays(start, dest(destId).days - 1))}`)
    })
  }
  const vote = (id: string) => {
    const mine = s.votes[s.currentId] ?? []
    track('vote', { dest: id, on: !mine.includes(id) })
    up(d => {
      const v = d.votes[d.currentId] ?? []
      d.votes[d.currentId] = v.includes(id) ? v.filter(x => x !== id) : v.length >= 2 ? [v[1], id] : [...v, id]
      if (!v.includes(id)) log(d, 'vote', `投给了${dest(id).name}`)
    })
  }
  return { s, up, ranked, days, me, isLeader, lock, vote, myVotes: s.votes[s.currentId] ?? [] }
}

export default function Destinations() {
  const [tab, setTab] = useState<'compare' | 'align'>('compare')
  const { s } = useApp()
  return (
    <div>
      <PageHead title="目的地" sub={s.locked ? '已定案，投票与分析保留供复盘' : '投票 + 预算 + 档期，一起选出最多人能去的地方'}
        action={<Segmented value={tab} onChange={setTab} items={[{ value: 'compare', label: '对比投票' }, { value: 'align', label: '档期与预算' }]} />} />
      {tab === 'compare' ? <Compare /> : <Align />}
    </div>
  )
}

function Compare() {
  const { s, up, ranked, me, isLeader, lock, vote, myVotes } = useDecision()
  const { go } = useNav()
  const toast = useToast()
  const top = ranked[0]
  const lockedD = s.locked ? dest(s.locked.destId) : null
  const budgetPick = [...ranked].filter(r => r.overBudget.length === 0).sort((a, b) => b.score - a.score)[0]

  return (
    <div className="space-y-5">
      {s.locked && lockedD ? (
        <Card className="border-brand-200 bg-gradient-to-r from-brand-50 to-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white"><Lock size={22} /></div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-brand-700">团长已定案{s.locked.byRecommendation ? ' · 采纳系统推荐' : ' · 团长改选'}</div>
                <div className="text-xl font-semibold text-ink">{lockedD.name} · {mmdd(s.locked.startDate)}–{mmdd(addDays(s.locked.startDate, lockedD.days - 1))}</div>
                <div className="text-[13px] text-muted">{s.members.filter(m => m.confirmed).length}/{s.members.length} 人已确认参加</div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => go('dest', lockedD.id)}>目的地详情</Button>
              {isLeader && <Button variant="ghost" onClick={() => { if (confirm('解除定案后，成员的确认状态会清空，确定吗？')) { track('trip_unlock'); up(d => { d.locked = null; d.members.forEach(m => { m.confirmed = false }); log(d, 'lock', '解除了定案') }) } }}><Unlock size={15} />解除定案</Button>}
            </div>
          </div>
        </Card>
      ) : top && (
        <Card className="overflow-hidden" pad={false}>
          <div className="grid md:grid-cols-[280px_1fr]">
            <Cover d={top.dest} className="h-40 md:h-full"><div className="flex h-full items-end p-4"><Badge tone="amber" className="!bg-amber-400 !text-amber-950 !ring-0"><Sparkles size={12} />系统推荐</Badge></div></Cover>
            <div className="p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h2 className="text-xl font-semibold text-ink">{top.dest.name}</h2><span className="num text-sm text-muted">综合 {(top.score * 100).toFixed(0)} 分 · {top.dest.days} 天</span></div>
              <ul className="mt-3 space-y-1.5 text-[13px] text-slate-700">{top.reasons.map(r => <li key={r} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-brand-600" />{r}</li>)}</ul>
              {top.overBudget.length > 0 && budgetPick && budgetPick.dest.id !== top.dest.id && (
                <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[13px] text-amber-800"><Scale size={16} className="mt-0.5 shrink-0" />
                  <span>取舍提示：有 {top.overBudget.length} 人预算偏紧。如果优先照顾预算，<b>{budgetPick.dest.name}</b> 全员都在预算内（综合 {(budgetPick.score * 100).toFixed(0)} 分）。</span></div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button disabled={!isLeader} onClick={() => { lock(top.dest.id, top.window?.start ?? s.startDate, true); toast(`已定案：${top.dest.name}`); go('trip') }}><ThumbsUp size={15} />采纳推荐并定案</Button>
                <Button variant="secondary" onClick={() => go('dest', top.dest.id)}>查看详情</Button>
                {!isLeader && <span className="text-[12px] text-muted">仅团长可定案</span>}
              </div>
              <p className="mt-3 text-[11px] text-muted">评分 = 得票 40% + 预算匹配 30%（按每人出发城市测算）+ 档期可行 30%</p>
            </div>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-ink">候选目的地 <span className="font-normal text-muted">· 你已投 {myVotes.length}/2 票</span></h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ranked.map((r, i) => <DestCard key={r.dest.id} r={r} rank={i} s={s} myCost={r.costs[me.id]} voted={myVotes.includes(r.dest.id)} onVote={() => vote(r.dest.id)} onOpen={() => go('dest', r.dest.id)}
          onLock={isLeader && !s.locked && i > 0 ? () => { if (confirm(`不采纳推荐，改定为${r.dest.name}？`)) { lock(r.dest.id, r.window?.start ?? s.startDate, false); go('trip') } } : undefined} />)}
      </div>
    </div>
  )
}

function DestCard({ r, rank, s, myCost, voted, onVote, onOpen, onLock }: { r: Scored; rank: number; s: State; myCost: number; voted: boolean; onVote: () => void; onOpen: () => void; onLock?: () => void }) {
  const voters = s.members.filter(m => (s.votes[m.id] ?? []).includes(r.dest.id))
  const me = s.members.find(m => m.id === s.currentId)!
  const isLocked = s.locked?.destId === r.dest.id
  return (
    <Card pad={false} className={cx('group overflow-hidden transition hover:shadow-pop', voted && 'ring-2 ring-brand-400')}>
      <button onClick={onOpen} className="block w-full text-left">
        <Cover d={r.dest} className="h-40">
          <div className="flex h-full flex-col justify-between p-3.5">
            <div className="flex justify-between">
              {isLocked ? <Badge tone="green" className="!bg-white/95">已定案</Badge> : rank === 0 && !s.locked ? <Badge className="!bg-amber-400 !text-amber-950 !ring-0"><Sparkles size={11} />推荐</Badge> : <span />}
              <span className="num rounded-full bg-black/40 px-2 py-0.5 text-[12px] font-semibold text-white backdrop-blur">{(r.score * 100).toFixed(0)} 分</span>
            </div>
            <div className="text-white"><div className="text-lg font-semibold leading-tight">{r.dest.name}</div><div className="text-[12px] text-white/80">{r.dest.province} · 建议 {r.dest.days} 天</div></div>
          </div>
        </Cover>
      </button>
      <div className="p-4">
        <p className="line-clamp-1 text-[13px] text-slate-600">{r.dest.tagline}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
          <div><div className={cx('num text-sm font-semibold', myCost > me.budgetMax ? 'text-rose-600' : 'text-ink')}>{yuan(myCost)}</div><div className="text-[11px] text-muted">我的人均</div></div>
          <div><div className="num text-sm font-semibold text-ink">{s.members.length - r.overBudget.length}/{s.members.length}</div><div className="text-[11px] text-muted">预算内</div></div>
          <div><div className="num text-sm font-semibold text-ink">{r.window?.ids.length ?? 0}/{s.members.length}</div><div className="text-[11px] text-muted">档期可去</div></div>
        </div>
        <div className="mt-3 space-y-1">
          {([['得票', r.voteScore], ['预算', r.budgetScore], ['档期', r.timeScore]] as const).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-[11px] text-muted"><span className="w-7">{k}</span><Bar value={v} className="flex-1" h="h-1" /></div>
          ))}
        </div>
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">{voters.length ? <AvatarStack members={voters} size={24} max={4} /> : null}<span className="text-[12px] text-muted">{r.votes} 票</span></div>
          <div className="flex gap-1.5">
            {onLock && <Button size="sm" variant="ghost" onClick={onLock}>改定</Button>}
            <Button size="sm" variant={voted ? 'primary' : 'secondary'} onClick={onVote}>{voted ? <><Check size={14} />已投</> : '投一票'}</Button>
            <Button size="sm" variant="ghost" onClick={onOpen} className="!px-2" title="详情"><ChevronRight size={16} /></Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

function Align() {
  const { s, ranked, days, isLeader } = useDecision()
  const n = s.members.length
  const h = heat(s.members, days)
  const d = dest(s.locked?.destId ?? ranked[0]?.dest.id ?? s.destId)
  const win = bestWindow(s.members, days, d.days)
  const b = budgetOverlap(s.members)
  const lead = days.length ? (weekday(days[0]) + 6) % 7 : 0
  const max = Math.max(6000, ...s.members.map(m => m.budgetMax))
  const pct = (v: number) => `${(v / max) * 100}%`
  const me = s.currentId

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHead icon={<CalendarDays size={18} />} title="档期热力图" sub={`颜色越深，当天能去的人越多；框内为「${d.name} ${d.days} 天」全员到齐最多的档期`} />
        {win && <div className="mb-4 flex items-center gap-3 rounded-xl bg-brand-50 p-3"><Users size={18} className="shrink-0 text-brand-600" /><div className="text-[13px] text-brand-800">最佳档期 <b>{mmdd(win.start)}–{mmdd(win.end)}</b>，{win.ids.length}/{n} 人全程可去{win.ids.length < n && `；${s.members.filter(m => !win.ids.includes(m.id)).map(m => m.name).join('、')} 有冲突`}</div></div>}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-muted">{['一', '二', '三', '四', '五', '六', '日'].map(w => <div key={w}>{w}</div>)}</div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: lead }).map((_, i) => <div key={'p' + i} />)}
          {days.map(day => {
            const c = h[day].length, a = n ? c / n : 0, inWin = win && day >= win.start && day <= win.end
            return (
              <div key={day} title={`${day}：${c} 人可出行`} className={cx('flex aspect-square flex-col items-center justify-center rounded-lg text-[12px]', inWin && 'ring-2 ring-amber-400 ring-offset-1')}
                style={{ background: `rgba(19,126,111,${0.06 + a * 0.84})`, color: a > 0.55 ? 'white' : '#344054' }}>
                <span className="num font-semibold">{+day.slice(8)}</span><span className="num text-[10px] opacity-80">{c}人</span>
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted"><span>0 人</span><div className="h-2 flex-1 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(19,126,111,.06), rgba(19,126,111,.9))' }} /><span>{n} 人</span></div>
      </Card>

      <Card>
        <CardHead icon={<Wallet size={18} />} title="预算交集" sub="匿名展示：只有你自己的预算会标出名字" />
        <div className={cx('mb-4 rounded-xl p-3 text-[13px]', b.full ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>
          推荐人均预算 <b className="num">¥{b.lo.toLocaleString()} – ¥{b.hi.toLocaleString()}</b>，覆盖 {b.inIds.length}/{n} 人
          {b.outIds.length > 0 && (isLeader ? `；建议私下沟通：${s.members.filter(m => b.outIds.includes(m.id)).map(m => m.name).join('、')}` : `；有 ${b.outIds.length} 人的预算在区间外`)}
        </div>
        <div className="space-y-2.5">
          {[...s.members].sort((x, y) => x.budgetMin - y.budgetMin).map((m, i) => {
            const out = b.outIds.includes(m.id), mine = m.id === me
            return (
              <div key={m.id} className="flex items-center gap-3 text-[12px]">
                <span className={cx('w-14 shrink-0 truncate', mine ? 'font-semibold text-brand-700' : 'text-muted')}>{mine ? `我` : `成员 ${String.fromCharCode(65 + i)}`}</span>
                <div className="relative h-6 flex-1 rounded-md bg-slate-100">
                  <div className="absolute inset-y-0 bg-emerald-200/70" style={{ left: pct(b.lo), width: `max(2px, ${pct(b.hi - b.lo)})` }} />
                  <div className={cx('absolute inset-y-1.5 rounded', out ? 'bg-rose-400' : mine ? 'bg-brand-600' : 'bg-slate-400')} style={{ left: pct(m.budgetMin), width: pct(m.budgetMax - m.budgetMin) }} />
                </div>
                {mine ? <span className="num w-20 shrink-0 text-right text-slate-600">{m.budgetMin}–{m.budgetMax}</span> : <span className="w-20 shrink-0 text-right text-slate-300">已填写</span>}
              </div>
            )
          })}
          <div className="flex justify-between pl-[68px] pr-[92px] text-[10px] text-muted"><span>¥0</span><span>¥{(max / 2).toLocaleString()}</span><span>¥{max.toLocaleString()}</span></div>
        </div>
      </Card>
    </div>
  )
}
