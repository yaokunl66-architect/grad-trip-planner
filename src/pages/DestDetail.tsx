import { useState } from 'react'
import { Wand2, ArrowLeft, CloudSun, TrainFront, Plane, BedDouble, Ticket, Lightbulb, PieChart, Check, ExternalLink, Clock, Sparkles, Users, ThumbsUp } from 'lucide-react'
import { useNav } from '../nav'
import { Card, CardHead, Button, Badge, Avatar, Segmented, yuan, useToast, cx, inputCls } from '../components/ui'
import Cover from '../components/Cover'
import { TripWeather, NowWeather } from '../components/Weather'
import { city, dest } from '../data/destinations'
import { estimateTransport, pickTransport, lodgingPlans, costFor } from '../utils/pricing'
import { addDays, mmdd } from '../utils/date'
import { useDecision } from './Destinations'
import MapView from '../components/LazyMap'
import { Legend } from '../components/charts'
import { KIND_COLOR } from '../utils/analytics'
import { makeItems } from '../data/mock'
import type { PoiKind } from '../types'

const KIND: Record<PoiKind, { label: string; tone: 'brand' | 'amber' | 'violet' | 'green' | 'blue' | 'slate' }> = {
  sight: { label: '地标', tone: 'blue' }, food: { label: '美食', tone: 'amber' }, night: { label: '夜游', tone: 'violet' },
  nature: { label: '自然', tone: 'green' }, culture: { label: '人文', tone: 'brand' }, transit: { label: '交通', tone: 'slate' },
}
const SECTIONS = [['cost', '花费'], ['weather', '天气'], ['transport', '交通'], ['stay', '住宿'], ['play', '玩法'], ['tips', '近况贴士']] as const

export default function DestDetail({ id }: { id: string }) {
  const { s, up, ranked, me, isLeader, lock, vote, myVotes } = useDecision()
  const { go } = useNav()
  const toast = useToast()
  const d = dest(id)
  const r = ranked.find(x => x.dest.id === id)
  const rank = ranked.findIndex(x => x.dest.id === id)
  const [who, setWho] = useState(me.id)
  const person = s.members.find(m => m.id === who) ?? me
  const start = s.locked?.destId === id ? s.locked.startDate : r?.window?.start ?? s.startDate
  const [wMode, setWMode] = useState<'trip' | 'now'>('trip')
  const from = city(person.originId), to = city(d.cityId)
  const options = estimateTransport(from, to, start)
  const pick = pickTransport(options)
  const plans = lodgingPlans(d, s.members.length)
  const cost = costFor(person, d, s.members.length, start, s.locked?.destId === id ? s.items : undefined)
  const voted = myVotes.includes(id)
  const seg = [{ k: '往返交通', v: cost.transport, c: 'bg-brand-500' }, { k: `住宿 ${d.days - 1} 晚`, v: cost.lodging, c: 'bg-sky-400' }, { k: '门票活动', v: cost.activities, c: 'bg-amber-400' }, { k: '吃喝市内', v: cost.local, c: 'bg-violet-400' }]
  const jump = (k: string) => document.getElementById('sec-' + k)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="space-y-5">
      <button onClick={() => go('dest')} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />全部目的地</button>

      <Cover d={d} className="h-[240px] rounded-3xl sm:h-[300px]">
        <div className="flex h-full flex-col justify-between p-5 text-white sm:p-7">
          <div className="flex justify-between gap-2">
            <div className="flex gap-2">{rank === 0 && !s.locked && <Badge className="!bg-amber-400 !text-amber-950 !ring-0"><Sparkles size={12} />系统推荐</Badge>}{s.locked?.destId === id && <Badge tone="green" className="!bg-white/95">已定案</Badge>}</div>
            {d.credit && <a href={d.credit.source} target="_blank" rel="noreferrer" className="text-[10px] text-white/60 hover:text-white">© {d.credit.author} · {d.credit.license}</a>}
          </div>
          <div>
            <div className="text-[13px] text-white/85">{d.province}</div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{d.name}</h1>
            <p className="mt-1.5 max-w-xl text-[14px] text-white/90">{d.tagline}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{d.tags.map(t => <span key={t} className="rounded-full bg-white/20 px-2.5 py-0.5 text-[12px] backdrop-blur">{t}</span>)}</div>
          </div>
        </div>
      </Cover>

      {/* 关键指标 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['综合评分', r ? `${(r.score * 100).toFixed(0)} 分` : '-', `第 ${rank + 1} 名 · ${r?.votes ?? 0} 票`], ['全团人均', r ? `${yuan(r.costMin)}–${(r.costMax / 1000).toFixed(1)}k` : '-', `${s.members.length - (r?.overBudget.length ?? 0)}/${s.members.length} 人在预算内`], ['建议天数', `${d.days} 天`, `最佳季节 ${d.bestSeason}`], ['最佳档期', r?.window ? `${mmdd(r.window.start)}–${mmdd(r.window.end)}` : '-', `${r?.window?.ids.length ?? 0}/${s.members.length} 人全程可去`]].map(([k, v, h]) => (
          <Card key={k} className="!p-4"><div className="text-[12px] text-muted">{k}</div><div className="num mt-1 text-lg font-semibold text-ink">{v}</div><div className="mt-0.5 truncate text-[11px] text-muted">{h}</div></Card>
        ))}
      </div>

      <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-canvas/95 px-4 py-2 backdrop-blur lg:top-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-white/90 lg:px-2">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          {SECTIONS.map(([k, l]) => <button key={k} onClick={() => jump(k)} className="h-8 shrink-0 rounded-lg px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-100 hover:text-ink">{l}</button>)}
          <div className="ml-auto flex shrink-0 gap-1.5 pl-2">
            <Button size="sm" variant={voted ? 'primary' : 'secondary'} onClick={() => vote(id)}>{voted ? <><Check size={14} />已投</> : '投一票'}</Button>
            {(!s.locked || s.locked.destId === id) && <Button size="sm" variant="secondary" onClick={() => { if (!s.locked) up(x => { x.destId = id; x.items = makeItems(id) }); go('trip') }}><Wand2 size={14} />按预算规划</Button>}
            {isLeader && !s.locked && <Button size="sm" variant="dark" onClick={() => { lock(id, start, rank === 0); toast(`已定案：${d.name}`); go('trip') }}><ThumbsUp size={14} />定为目的地</Button>}
          </div>
        </div>
      </div>

      <p className="text-[14px] leading-relaxed text-slate-700">{d.intro}</p>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 space-y-5 lg:col-span-3">
          {/* 花费拆解 */}
          <Card>
            <div id="sec-cost" className="scroll-mt-32" />
            <CardHead icon={<PieChart size={18} />} title="人均花费拆解" sub="按出发城市测算：往返交通 + 住宿 + 门票活动 + 吃喝市内" action={
              <select aria-label="选择成员" className={cx(inputCls, '!h-8 !w-auto !text-[13px]')} value={who} onChange={e => setWho(e.target.value)}>{s.members.map(m => <option key={m.id} value={m.id}>{m.id === me.id ? `我（${m.name}）` : m.name}</option>)}</select>
            } />
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><div className="num text-3xl font-semibold tracking-tight text-ink">{yuan(cost.total)}</div><div className="text-[13px] text-muted">{from.name} → {d.name} · {d.days} 天 {d.days - 1} 晚</div></div>
              {who === me.id ? (cost.total <= person.budgetMax ? <Badge tone="green">在你的预算内</Badge> : <Badge tone="rose">超出预算 {yuan(cost.total - person.budgetMax)}</Badge>) : <Badge tone="slate">他人预算不公开</Badge>}
            </div>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full">{seg.map(x => <div key={x.k} className={x.c} style={{ width: `${(x.v / cost.total) * 100}%` }} title={`${x.k} ${yuan(x.v)}`} />)}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-4">
              {seg.map(x => <div key={x.k}><div className="flex items-center gap-1.5 text-muted"><i className={cx('h-2 w-2 rounded-full', x.c)} />{x.k}</div><div className="num mt-0.5 font-semibold text-ink">{yuan(x.v)}</div></div>)}
            </div>
            {r && (
              <div className="mt-5 border-t border-line pt-4">
                <div className="mb-2 flex items-baseline justify-between text-[13px] font-medium text-ink">全团视角<span className="text-[11px] font-normal text-muted">{isLeader ? '团长可见预算状态，便于私下沟通' : '他人预算状态不公开'}</span></div>
                <div className="space-y-1.5">
                  {s.members.map(m => { const c = r.costs[m.id], over = r.overBudget.includes(m.id); return (
                    <div key={m.id} className="flex items-center gap-2.5 text-[12px]">
                      <Avatar m={m} size={22} /><span className="w-12 truncate text-slate-700">{m.name}</span><span className="w-10 text-muted">{city(m.originId).name}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className={cx('h-full rounded-full', over && (isLeader || m.id === me.id) ? 'bg-rose-400' : 'bg-brand-400')} style={{ width: `${(c / r.costMax) * 100}%` }} /></div>
                      <span className="num w-14 text-right font-medium text-ink">{yuan(c)}</span>
                      <span className="w-12 text-right">{isLeader || m.id === me.id ? (over ? <span className="text-rose-600">偏紧</span> : <span className="text-emerald-600">OK</span>) : <span className="text-slate-300">—</span>}</span>
                    </div>
                  ) })}
                </div>
              </div>
            )}
          </Card>

          {/* 交通比价 */}
          <Card>
            <div id="sec-transport" className="scroll-mt-32" />
            <CardHead icon={<TrainFront size={18} />} title={`交通比价 · ${from.name} → ${d.name}`} sub={`单程参考价 · ${mmdd(start)} 出发`} />
            {options.length === 0 ? <div className="rounded-xl bg-slate-50 p-4 text-[13px] text-muted">本地出发，无需大交通</div> : (
              <div className="space-y-2.5">
                {options.map(o => {
                  const cheapest = o.price === Math.min(...options.map(x => x.price)), fastest = o.hours === Math.min(...options.map(x => x.hours)), rec = pick === o
                  const Icon = o.mode === 'flight' ? Plane : TrainFront
                  return (
                    <div key={o.mode} className={cx('flex flex-wrap items-center gap-3 rounded-xl border p-3.5', rec ? 'border-brand-300 bg-brand-50/50' : 'border-line')}>
                      <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', rec ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}><Icon size={19} /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">{o.label}{rec && <Badge tone="brand">推荐</Badge>}{cheapest && <Badge tone="green">最便宜</Badge>}{fastest && <Badge tone="blue">最快</Badge>}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-[12px] text-muted"><Clock size={12} />约 {o.hours} 小时{o.note && ` · ${o.note}`}</div>
                      </div>
                      <div className="text-right"><div className="num text-lg font-semibold text-ink">{yuan(o.price)}</div><a href={o.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[12px] text-brand-700 hover:underline">{o.linkLabel}<ExternalLink size={11} /></a></div>
                    </div>
                  )
                })}
                <p className="text-[11px] text-muted">参考价按里程估算，实际以 12306 / 携程实时价格为准。推荐规则：8 小时内可达的最便宜方式，否则选飞机。</p>
              </div>
            )}
          </Card>

          {/* 住宿 */}
          <Card>
            <div id="sec-stay" className="scroll-mt-32" />
            <CardHead icon={<BedDouble size={18} />} title={`住宿与分房 · ${s.members.length} 人`} sub={`推荐住 ${d.stayArea}`} />
            <div className="grid gap-2.5 sm:grid-cols-3">
              {plans.map(p => { const best = p.id === 'villa'; return (
                <div key={p.id} className={cx('rounded-xl border p-3.5', best ? 'border-brand-300 bg-brand-50/50' : 'border-line')}>
                  <div className="flex items-center justify-between gap-1"><span className="text-sm font-medium text-ink">{p.label}</span>{best && <Badge tone="brand">大团首选</Badge>}</div>
                  <div className="num mt-2 text-xl font-semibold text-ink">{yuan(p.perPersonNight)}<span className="text-[12px] font-normal text-muted"> /人/晚</span></div>
                  <div className="mt-1 text-[12px] text-muted">{p.desc}</div>
                  <div className="mt-2 text-[12px] text-slate-600">{p.fit}</div>
                </div>
              ) })}
            </div>
          </Card>

          {/* 玩法 */}
          <Card>
            <div id="sec-play" className="scroll-mt-32" />
            <CardHead icon={<Ticket size={18} />} title="热门玩法" sub={`${d.pois.length} 个地点 · 门票为成人参考价，学生多有优惠`} />
            <MapView className="mb-2" height={280} points={d.pois.map((p, i) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.name, sub: `${KIND[p.kind].label} · ${p.ticket ? '¥' + p.ticket : '免费'} · 约 ${p.hours} 小时`, n: i + 1, color: p.kind === 'food' ? KIND_COLOR.food : p.kind === 'night' ? KIND_COLOR.night : KIND_COLOR.sight, href: `https://uri.amap.com/marker?position=${p.lng},${p.lat}&name=${encodeURIComponent(p.name)}&coordinate=wgs84&callnative=1` }))} />
            <Legend className="mb-4" items={[{ label: '景点', color: KIND_COLOR.sight }, { label: '美食', color: KIND_COLOR.food }, { label: '夜游', color: KIND_COLOR.night }]} />
            <ul className="divide-y divide-line">
              {d.pois.map((p, i) => (
                <li key={p.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[13px] font-semibold text-slate-600">{i + 1}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">{p.name}<Badge tone={KIND[p.kind].tone}>{KIND[p.kind].label}</Badge></div>
                    <div className="mt-0.5 text-[12px] text-muted">建议游玩 {p.hours} 小时{p.tip && ` · ${p.tip}`}</div>
                  </div>
                  <div className="num shrink-0 text-sm font-medium text-ink">{p.ticket ? yuan(p.ticket) : <span className="text-emerald-600">免费</span>}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card>
            <div id="sec-weather" className="scroll-mt-32" />
            <CardHead icon={<CloudSun size={18} />} title="天气" action={<Segmented value={wMode} onChange={setWMode} items={[{ value: 'trip', label: '出行日' }, { value: 'now', label: '近 7 天' }]} />} />
            {wMode === 'trip' ? <TripWeather lat={to.lat} lng={to.lng} start={start} days={d.days} /> : <><NowWeather lat={to.lat} lng={to.lng} /><p className="mt-2 text-[12px] text-muted">{d.name}当下的实时预报 · 数据：Open-Meteo</p></>}
          </Card>

          <Card>
            <div id="sec-tips" className="scroll-mt-32" />
            <CardHead icon={<Lightbulb size={18} />} title="近况与贴士" sub="编辑整理 · 出行前请以官方信息为准" />
            <ul className="space-y-3">
              {d.tips.map(t => <li key={t.title} className="border-l-2 border-amber-400 pl-3"><div className="text-[13px] font-semibold text-ink">{t.title}</div><div className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{t.body}</div></li>)}
            </ul>
            <div className="mt-3 text-[12px] text-muted">最佳季节：{d.bestSeason}</div>
          </Card>

          <Card>
            <CardHead icon={<Users size={18} />} title="谁投了这里" />
            {(() => { const vs = s.members.filter(m => (s.votes[m.id] ?? []).includes(id)); return vs.length ? (
              <div className="flex flex-wrap gap-2">{vs.map(m => <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 py-1 pl-1 pr-2.5 text-[12px] text-slate-700"><Avatar m={m} size={22} />{m.name}</span>)}</div>
            ) : <div className="text-[13px] text-muted">还没有人投票</div> })()}
            {r?.window && <div className="mt-3 text-[12px] text-muted">建议出行：{mmdd(r.window.start)}–{mmdd(addDays(r.window.start, d.days - 1))}</div>}
          </Card>
        </div>
      </div>
    </div>
  )
}
