import { CalendarDays, Wallet, Vote, Sparkles, ThumbsUp, Lock, Unlock } from 'lucide-react'
import type { State } from '../types'
import { Avatar, Badge, Btn, Card, H2 } from './ui'
import { span, heat, bestWindow, budgetOverlap } from '../utils/overlap'
import { scoreDests } from '../utils/recommend'
import { DESTS, makeItems } from '../data/mock'
import { mmdd, weekday, addDays } from '../utils/date'
import { track } from '../utils/track'
import type { TabId } from '../utils/progress'

type Props = { s: State; up: (fn: (d: State) => void) => void; goto: (t: TabId) => void }

export default function Align({ s, up, goto }: Props) {
  const n = s.members.length
  const days = span(s.members)
  const h = heat(s.members, days)
  const dest = DESTS.find(d => d.id === s.destId) ?? DESTS[0]
  const win = bestWindow(s.members, days, dest.days)
  const b = budgetOverlap(s.members)
  const ranked = scoreDests(s.members, s.votes, DESTS, days)
  const top = ranked[0]
  const myVotes = s.votes[s.currentId] ?? []
  const lead = days.length ? (weekday(days[0]) + 6) % 7 : 0
  const scaleMax = Math.max(4000, ...s.members.map(m => m.budgetMax))
  const pct = (v: number) => `${(v / scaleMax) * 100}%`
  const isLeader = s.members.find(m => m.id === s.currentId)?.role === 'leader'
  const lockedDest = DESTS.find(d => d.id === s.locked?.destId)
  const toggleVote = (id: string) => {
    track('vote', { dest: id, on: !myVotes.includes(id) })
    up(d => {
      const v = d.votes[d.currentId] ?? []
      d.votes[d.currentId] = v.includes(id) ? v.filter(x => x !== id) : v.length >= 2 ? [v[1], id] : [...v, id]
    })
  }
  const lock = (destId: string, start: string, byRec: boolean) => {
    track('trip_lock', { dest: destId, byRecommendation: byRec })
    up(d => {
      if (d.destId !== destId) d.items = makeItems(destId)
      d.destId = destId; d.startDate = start
      d.locked = { destId, startDate: start, byRecommendation: byRec }
      d.members.forEach(m => { m.confirmed = m.role === 'leader' })
    })
    goto('trip')
  }

  return (
    <div className="space-y-4">
      {s.locked && lockedDest ? (
        <Card className="bg-gradient-to-br from-emerald-50 to-cyan-50 !ring-emerald-200">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Lock size={15} />团长已定案{s.locked.byRecommendation && '（采纳系统推荐）'}</div>
              <div className="mt-1 text-2xl font-bold text-slate-800">{lockedDest.emoji} {lockedDest.name} <span className="text-base font-medium text-slate-500">· {mmdd(s.locked.startDate)}–{mmdd(addDays(s.locked.startDate, lockedDest.days - 1))}</span></div>
              <p className="mt-1 text-sm text-slate-600">已确认参加 {s.members.filter(m => m.confirmed).length}/{n} 人 · 投票与交集分析保留，供复盘参考</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => goto('trip')}>查看行程</Btn>
              {isLeader && <Btn kind="ghost" onClick={() => { if (confirm('解除定案后，成员的确认状态将清空，确定？')) { track('trip_unlock'); up(d => { d.locked = null; d.members.forEach(m => { m.confirmed = false }) }) } }}><Unlock size={14} />解除定案</Btn>}
            </div>
          </div>
        </Card>
      ) : top && (
        <Card className="bg-gradient-to-br from-amber-50 to-pink-50 !ring-amber-200">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-700"><Sparkles size={16} />系统综合推荐</div>
              <div className="mt-1 text-2xl font-bold text-slate-800">{top.dest.emoji} {top.dest.name} <span className="text-base font-medium text-slate-500">· {top.dest.days} 天 · 综合分 {(top.score * 100).toFixed(0)}</span></div>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">{top.reasons.map(r => <li key={r}>✓ {r}</li>)}</ul>
              <p className="mt-2 text-xs text-slate-400">算法：得票 40% + 预算匹配度 30% + 时间可行性 30%</p>
            </div>
            <div className="flex flex-col items-stretch gap-1">
              <Btn disabled={!isLeader} onClick={() => lock(top.dest.id, top.window?.start ?? s.startDate, true)}><ThumbsUp size={14} />采用推荐并定案</Btn>
              {!isLeader && <span className="text-center text-xs text-slate-400">仅团长可定案，可在顶部切换身份</span>}
            </div>
          </div>
        </Card>
      )}

      <Card>
        <H2 icon={<Vote size={18} />} title="目的地投票" sub={`以「${s.members.find(m => m.id === s.currentId)?.name}」身份投票，每人最多 2 票，可在顶部切换身份`} />
        <div className="grid gap-3 sm:grid-cols-2">
          {ranked.map((r, i) => {
            const voted = myVotes.includes(r.dest.id)
            const voters = s.members.filter(m => (s.votes[m.id] ?? []).includes(r.dest.id))
            return (
              <div key={r.dest.id} className={`rounded-xl border p-3 ${voted ? 'border-cyan-400 bg-cyan-50/60' : 'border-slate-200'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><div className="font-semibold text-slate-800">{r.dest.emoji} {r.dest.name} {i === 0 && <Badge tone="amber">推荐</Badge>}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{r.dest.blurb}</div></div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Btn kind={voted ? 'primary' : 'ghost'} onClick={() => toggleVote(r.dest.id)}>{voted ? '已投' : '投票'}</Btn>
                    {isLeader && !s.locked && i > 0 && <button className="text-[11px] text-slate-400 hover:text-cyan-600" onClick={() => confirm(`不采纳推荐，改定${r.dest.name}？`) && lock(r.dest.id, r.window?.start ?? s.startDate, false)}>改定这里</button>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">{r.dest.tags.map(t => <Badge key={t} tone="slate">{t}</Badge>)}<Badge tone="amber">人均 ¥{r.dest.costPerPerson}</Badge><Badge>{r.dest.days} 天</Badge></div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex -space-x-1.5">{voters.map(m => <Avatar key={m.id} m={m} size={22} />)}</div>
                  <span className="text-xs text-slate-500">{r.votes} 票</span>
                  <div className="ml-auto text-right text-xs text-slate-500">综合 <b className="text-slate-700">{(r.score * 100).toFixed(0)}</b></div>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-slate-500">
                  {[['得票', r.voteScore], ['预算', r.budgetScore], ['时间', r.timeScore]].map(([k, v]) => (
                    <div key={k as string}>{k}<div className="mt-0.5 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-cyan-400" style={{ width: `${(v as number) * 100}%` }} /></div></div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <Card>
        <H2 icon={<CalendarDays size={18} />} title="时间交集" sub={`颜色越深可出行人数越多；金框为「${dest.name} ${dest.days} 天」全员到齐最多的连续档期`} />
        {win && <div className="mb-3 rounded-xl bg-cyan-50 p-3 text-sm text-cyan-800">🎯 最佳档期 <b>{mmdd(win.start)} – {mmdd(win.end)}</b>（{dest.days} 天），{win.ids.length}/{n} 人全程可出行
          {win.ids.length < n && <span className="text-cyan-700/80">；缺席：{s.members.filter(m => !win.ids.includes(m.id)).map(m => m.name).join('、')}</span>}</div>}
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400">{['一', '二', '三', '四', '五', '六', '日'].map(w => <div key={w}>{w}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: lead }).map((_, i) => <div key={'p' + i} />)}
          {days.map(d => {
            const c = h[d].length, inWin = win && d >= win.start && d <= win.end
            const a = n ? c / n : 0
            return (
              <div key={d} title={`${d}：${c} 人可出行`} className={`flex aspect-square flex-col items-center justify-center rounded-lg text-xs ${inWin ? 'ring-2 ring-amber-400' : ''}`}
                style={{ background: `rgba(6,182,212,${0.08 + a * 0.85})`, color: a > 0.55 ? 'white' : '#334155' }}>
                <span className="font-semibold">{+d.slice(8)}</span><span className="text-[10px] opacity-80">{c}人</span>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-slate-400">日期范围 {days[0] && mmdd(days[0])} – {days.length > 0 && mmdd(days[days.length - 1])}{days.length > 0 && `（${days[0].slice(0, 4)} 年）`}{win && ` · 出发日已设为 ${mmdd(s.startDate)}，返程 ${mmdd(addDays(s.startDate, dest.days - 1))}`}</p>
      </Card>

      <Card>
        <H2 icon={<Wallet size={18} />} title="预算交集" sub={b.full ? '全员预算存在交集' : '全员没有共同区间，以下为覆盖人数最多的区间'} />
        <div className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">💰 推荐人均预算 <b>¥{b.lo} – ¥{b.hi}</b>，覆盖 {b.inIds.length}/{n} 人
          {b.outIds.length > 0 && <span>；需单独沟通：{s.members.filter(m => b.outIds.includes(m.id)).map(m => `${m.name}（${m.budgetMin > b.hi ? '预期更高' : '预算偏紧'}）`).join('、')}</span>}</div>
        <div className="relative space-y-2">
          {s.members.map(m => {
            const out = b.outIds.includes(m.id)
            return (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <span className={`w-12 shrink-0 truncate ${out ? 'font-semibold text-rose-500' : 'text-slate-600'}`}>{m.name}</span>
                <div className="relative h-5 flex-1 rounded bg-slate-100">
                  <div className="absolute inset-y-0 bg-emerald-200/70" style={{ left: pct(b.lo), width: `calc(${pct(b.hi - b.lo)} + 2px)` }} />
                  <div className={`absolute inset-y-1 rounded ${out ? 'bg-rose-400' : 'bg-cyan-500'}`} style={{ left: pct(m.budgetMin), width: pct(m.budgetMax - m.budgetMin) }} />
                </div>
                <span className="w-20 shrink-0 text-right text-slate-500 tabular-nums">{m.budgetMin}–{m.budgetMax}</span>
              </div>
            )
          })}
          <div className="flex justify-between pl-14 pr-22 text-[10px] text-slate-400"><span>¥0</span><span>¥{scaleMax / 2}</span><span>¥{scaleMax}</span></div>
        </div>
      </Card>
    </div>
  )
}
