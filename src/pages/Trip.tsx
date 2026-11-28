import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Navigation, Lock, CalendarPlus, ListChecks, Sparkles, MapPinned, Car, Footprints, UserPlus, Circle, CheckCircle2, RotateCcw, ExternalLink } from 'lucide-react'
import type { Item, Task } from '../types'
import { useApp, log, uid } from '../store'
import { useNav } from '../nav'
import { Card, CardHead, Button, Badge, Avatar, Segmented, PageHead, Sheet, Field, Bar, Empty, inputCls, yuan, useToast, cx } from '../components/ui'
import { amapMarker, amapRoute } from '../components/RouteMap'
import MapView from '../components/LazyMap'
import { Gantt, Legend, SERIES } from '../components/charts'
import { ganttRows, KIND_COLOR } from '../utils/analytics'
import { DESTS, dest } from '../data/destinations'
import { makeItems } from '../data/mock'
import { addDays, mmdd, weekday } from '../utils/date'
import { haversine, transitHint } from '../utils/pricing'
import { track } from '../utils/track'
import Planner from './Planner'
import { totals } from '../utils/planner'

const WD = ['日', '一', '二', '三', '四', '五', '六']

export default function Trip() {
  const { route } = useNav()
  const [tab, setTab] = useState<'budget' | 'plan' | 'prep'>(route.destId === 'plan' ? 'plan' : 'budget')
  const { s } = useApp()
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const nDays = Math.max(1, ...s.items.map(i => i.day + 1))
  const per = s.items.reduce((a, i) => a + (Number(i.cost) || 0), 0)
  const prepDone = s.tasks.filter(t => t.done).length
  return (
    <div>
      <PageHead title={<>{d.name}行程 {s.locked ? <Badge tone="green" className="ml-1 align-middle"><Lock size={11} />已定案</Badge> : <Badge tone="amber" className="ml-1 align-middle">草稿</Badge>}</>}
        sub={`${mmdd(start)}–${mmdd(addDays(start, nDays - 1))} · ${nDays} 天 · ${s.plan?.destId === d.id ? `拼图人均 ${yuan(totals(d, s.plan.slots).total)}` : `门票活动人均 ${yuan(per)}`}`}
        action={<Segmented value={tab} onChange={setTab} items={[{ value: 'budget', label: '预算拼图' }, { value: 'plan', label: '日程' }, { value: 'prep', label: <>准备 <span className="num text-muted">{prepDone}/{s.tasks.length}</span></> }]} />} />
      {tab === 'budget' ? <Planner /> : tab === 'plan' ? <Plan /> : <Prep />}
    </div>
  )
}

function Plan() {
  const { s, up } = useApp()
  const { go } = useNav()
  const toast = useToast()
  const d = dest(s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const nDays = Math.max(1, ...s.items.map(i => i.day + 1))
  const [day, setDay] = useState(0)
  const [edit, setEdit] = useState<Item | null>(null)
  const [view, setView] = useState<'list' | 'gantt'>('list')
  const [mapMode, setMapMode] = useState<'day' | 'all'>('day')
  const cur = Math.min(day, nDays - 1)
  const items = useMemo(() => s.items.filter(i => i.day === cur).sort((a, b) => a.time.localeCompare(b.time)), [s.items, cur])
  const dayCost = items.reduce((a, i) => a + (Number(i.cost) || 0), 0)
  const dayKm = items.slice(1).reduce((a, it, i) => items[i].lat != null && it.lat != null ? a + haversine({ lat: items[i].lat!, lng: items[i].lng! }, { lat: it.lat!, lng: it.lng! }) : a, 0)

  return (
    <div className="space-y-4">
      {!s.locked && (
        <Card className="!p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1 text-[13px] text-amber-800">行程草稿：还没定案，可以先选个目的地排着看。定案后目的地和日期会锁定。</div>
            <select aria-label="草稿目的地" className={cx(inputCls, '!h-9 !w-auto')} value={s.destId} onChange={e => { const id = e.target.value; if (confirm('切换会用新模板替换当前草稿，继续？')) up(x => { x.destId = id; x.items = makeItems(id) }); setDay(0) }}>
              {DESTS.map(x => <option key={x.id} value={x.id}>{x.name}（{x.days} 天模板）</option>)}
            </select>
            <Button variant="secondary" size="sm" onClick={() => go('dest')}>去定案</Button>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between gap-3">
        <div className="text-[13px] text-muted">共 {s.items.length} 项安排</div>
        <Segmented value={view} onChange={setView} items={[{ value: 'list', label: '按天列表' }, { value: 'gantt', label: '甘特图' }]} />
      </div>

      {view === 'gantt' && (
        <Card>
          <CardHead title="行程甘特图" sub="横轴为一天中的时刻，每天一行；悬停查看安排与花费" />
          <div className="-mx-1 overflow-x-auto"><div className="min-w-[640px] px-1"><Gantt rows={ganttRows(s)} /></div></div>
          <Legend className="mt-3" items={[{ label: '景点', color: KIND_COLOR.sight }, { label: '餐饮', color: KIND_COLOR.food }, { label: '夜游', color: KIND_COLOR.night }, { label: '其他', color: KIND_COLOR.other }]} />
        </Card>
      )}

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {Array.from({ length: nDays }).map((_, i) => { const date = addDays(start, i); const c = s.items.filter(x => x.day === i).length; return (
          <button key={i} onClick={() => setDay(i)} className={cx('flex min-w-[84px] shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition', cur === i ? 'border-brand-600 bg-brand-600 text-white shadow-sm' : 'border-line bg-white hover:border-brand-200')}>
            <span className="text-[13px] font-semibold">Day {i + 1}</span>
            <span className={cx('num text-[11px]', cur === i ? 'text-white/80' : 'text-muted')}>{mmdd(date)} 周{WD[weekday(date)]} · {c} 项</span>
          </button>
        ) })}
        <button onClick={() => { up(x => { x.items.push({ id: uid(), day: nDays, time: '10:00', place: '自由活动', activity: '待安排', cost: 0 }) }); setDay(nDays) }} className="flex min-w-[84px] shrink-0 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-3 text-[12px] text-muted hover:border-brand-300 hover:text-brand-700"><CalendarPlus size={17} />加一天</button>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHead title={`Day ${cur + 1} · ${mmdd(addDays(start, cur))} 周${WD[weekday(addDays(start, cur))]}`} sub={`${items.length} 项 · 人均 ${yuan(dayCost)} · 移动约 ${dayKm.toFixed(1)} km`}
            action={<Button size="sm" onClick={() => setEdit({ id: '', day: cur, time: items.length ? nextTime(items[items.length - 1].time) : '09:00', place: '', activity: '', cost: 0 })}><Plus size={15} />添加</Button>} />
          {items.length === 0 ? <Empty icon={<MapPinned size={22} />} title="这一天还没有安排" desc="从目的地的热门玩法里选，或自定义一个地点" action={<Button size="sm" onClick={() => setEdit({ id: '', day: cur, time: '09:00', place: '', activity: '', cost: 0 })}><Plus size={15} />添加行程</Button>} /> : (
            <ol className="relative">
              {items.map((it, i) => {
                const next = items[i + 1]
                const km = next && it.lat != null && next.lat != null ? haversine({ lat: it.lat, lng: it.lng! }, { lat: next.lat, lng: next.lng! }) : null
                return (
                  <li key={it.id}>
                    <div className="group flex gap-3">
                      <div className="flex w-12 shrink-0 flex-col items-center">
                        <span className="num rounded-lg bg-slate-100 px-1.5 py-0.5 text-[12px] font-semibold text-slate-700">{it.time}</span>
                        {next && <span className="mt-1 w-px flex-1 bg-slate-200" />}
                      </div>
                      <div className="min-w-0 flex-1 pb-2">
                        <div className="rounded-xl border border-line p-3 transition group-hover:border-brand-200">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm font-semibold text-ink"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] text-white">{i + 1}</span><span className="truncate">{it.place || '未命名地点'}</span></div>
                              <div className="mt-1 text-[13px] text-slate-600">{it.activity}</div>
                            </div>
                            <div className="num shrink-0 text-sm font-medium text-ink">{it.cost ? yuan(it.cost) : <span className="text-[12px] text-muted">免费</span>}</div>
                          </div>
                          <div className="-mb-1 -ml-2 mt-1.5 flex gap-0.5">
                            <Button size="sm" variant="ghost" onClick={() => setEdit(it)}><Pencil size={13} />编辑</Button>
                            {it.lat != null && <Button size="sm" variant="ghost" href={amapMarker(it)}><Navigation size={13} />地图</Button>}
                            <Button size="sm" variant="ghost" className="!text-rose-600" onClick={() => { track('item_delete'); up(x => { x.items = x.items.filter(y => y.id !== it.id) }); toast('已删除') }}><Trash2 size={13} />删除</Button>
                          </div>
                        </div>
                        {km != null && (
                          <a href={amapRoute(it, next!)} target="_blank" rel="noreferrer" className="my-1.5 ml-1 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] text-muted hover:bg-slate-100 hover:text-ink">
                            {km < 1.2 ? <Footprints size={13} /> : <Car size={13} />}{km.toFixed(1)} km · {transitHint(km)}<ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          {s.items.length > 0 && (
            <div className="mt-3 flex justify-end border-t border-line pt-3">
              <Button size="sm" variant="ghost" onClick={() => { if (confirm(`恢复为${d.name}官方模板？你的修改会丢失`)) { up(x => { x.items = makeItems(x.destId) }); setDay(0) } }}><RotateCcw size={13} />恢复模板</Button>
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            <Card>
              <CardHead title={mapMode === 'day' ? `Day ${cur + 1} 路线` : '全程路线'} sub="点标记查看地点，可跳转高德地图导航" action={<Segmented value={mapMode} onChange={setMapMode} items={[{ value: 'day', label: '当天' }, { value: 'all', label: '全程' }]} />} />
              {(() => {
                const days = mapMode === 'day' ? [cur] : Array.from({ length: nDays }, (_, i) => i)
                const per = days.map(dd => ({ dd, xs: s.items.filter(i => i.day === dd && i.lat != null).sort((a, b) => a.time.localeCompare(b.time)) }))
                const color = (dd: number) => mapMode === 'day' ? '#137e6f' : SERIES[dd % SERIES.length]
                const points = per.flatMap(({ dd, xs }) => xs.map((it, i) => ({ id: it.id, lat: it.lat!, lng: it.lng!, label: it.place, sub: `${mapMode === 'all' ? `Day ${dd + 1} · ` : ''}${it.time} · ${it.activity}`, color: color(dd), n: mapMode === 'day' ? i + 1 : `${dd + 1}`, href: amapMarker(it) })))
                const lines = per.map(({ dd, xs }) => ({ color: color(dd), points: xs.map(it => [it.lat!, it.lng!] as [number, number]) }))
                return <>
                  <MapView points={points} lines={lines} height={320} />
                  {mapMode === 'all' && <Legend className="mt-2" items={per.map(({ dd }) => ({ label: `Day ${dd + 1}`, color: color(dd) }))} />}
                </>
              })()}
              {mapMode === 'day' && items.length > 1 && items[0].lat != null && items[items.length - 1].lat != null && (
                <Button variant="secondary" className="mt-3 w-full" href={amapRoute(items[0], items[items.length - 1])}><Navigation size={15} />在高德地图中导航</Button>
              )}
            </Card>
          </div>
        </div>
      </div>

      <ItemSheet item={edit} onClose={() => setEdit(null)} destId={s.destId} />
    </div>
  )
}

const nextTime = (t: string) => { const h = Math.min(21, +t.slice(0, 2) + 2); return `${String(h).padStart(2, '0')}:${t.slice(3)}` }

function ItemSheet({ item, onClose, destId }: { item: Item | null; onClose: () => void; destId: string }) {
  const { up } = useApp()
  const toast = useToast()
  const d = dest(destId)
  const [f, setF] = useState<Item | null>(item)
  const [key, setKey] = useState<string>('')
  if (item && key !== item.id + item.day) { setKey(item.id + item.day); setF(item) }
  if (!item || !f) return null
  const pick = (pid: string) => {
    const p = d.pois.find(x => x.id === pid)
    if (!p) { setF({ ...f, poiId: undefined, lat: undefined, lng: undefined }); return }
    setF({ ...f, poiId: p.id, place: p.name, lat: p.lat, lng: p.lng, cost: f.cost || p.ticket, activity: f.activity || (p.tip ? p.tip.split('，')[0] : `游览${p.name}`) })
  }
  const save = () => {
    track(item.id ? 'item_edit' : 'item_add')
    up(x => { if (item.id) Object.assign(x.items.find(y => y.id === item.id)!, f); else x.items.push({ ...f, id: uid() }) })
    toast(item.id ? '已保存' : '已添加到行程'); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={item.id ? '编辑行程项' : `添加到 Day ${item.day + 1}`} footer={<><Button variant="secondary" size="lg" onClick={onClose}>取消</Button><Button size="lg" className="flex-1" disabled={!f.place.trim()} onClick={save}>保存</Button></>}>
      <div className="space-y-4">
        <Field label="从热门玩法选择" hint="选择后会自动带出位置和门票，可再修改">
          <select className={inputCls} value={f.poiId ?? ''} onChange={e => pick(e.target.value)}>
            <option value="">自定义地点</option>
            {d.pois.map(p => <option key={p.id} value={p.id}>{p.name}{p.ticket ? ` · ¥${p.ticket}` : ''}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-[120px_1fr] gap-3">
          <Field label="时间"><input type="time" className={inputCls} value={f.time} onChange={e => setF({ ...f, time: e.target.value })} /></Field>
          <Field label="地点"><input className={inputCls} value={f.place} placeholder="如：春熙路" onChange={e => setF({ ...f, place: e.target.value })} /></Field>
        </div>
        <Field label="安排"><input className={inputCls} value={f.activity} placeholder="如：逛街 + 吃串串" onChange={e => setF({ ...f, activity: e.target.value })} /></Field>
        <Field label="人均花费（元）"><input type="number" min={0} inputMode="numeric" className={inputCls} value={f.cost} onChange={e => setF({ ...f, cost: Math.max(0, +e.target.value) })} /></Field>
      </div>
    </Sheet>
  )
}

function Prep() {
  const { s, up } = useApp()
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | 'mine' | 'open'>('all')
  const [title, setTitle] = useState('')
  const d = dest(s.destId)
  const me = s.members.find(m => m.id === s.currentId)!
  const list = s.tasks.filter(t => filter === 'all' || (filter === 'mine' ? t.assigneeId === me.id : !t.assigneeId))
  const done = s.tasks.filter(t => t.done).length
  const suggestions = d.pois.filter(p => p.tip && /预约|实名/.test(p.tip)).map(p => `预约「${p.name}」`).filter(t => !s.tasks.some(x => x.title.includes(t.slice(3, -1))))
  const set = (id: string, fn: (t: Task) => void, msg?: string) => { up(x => { const t = x.tasks.find(y => y.id === id); if (t) fn(t) }); if (msg) toast(msg) }
  const add = (t: string) => { if (!t.trim()) return; track('task_add'); up(x => { x.tasks.push({ id: uid(), title: t.trim(), assigneeId: null, done: false }) }); setTitle('') }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="min-w-0 lg:col-span-2">
        <CardHead icon={<ListChecks size={18} />} title="行前准备" sub="把订房、订票、预约分到具体的人，团长不再一个人扛" action={<Segmented value={filter} onChange={setFilter} items={[{ value: 'all', label: '全部' }, { value: 'mine', label: '我的' }, { value: 'open', label: '待认领' }]} />} />
        <div className="mb-4 flex items-center gap-3"><Bar value={s.tasks.length ? done / s.tasks.length : 0} className="flex-1" h="h-2" /><span className="num text-[13px] text-muted">{done}/{s.tasks.length}</span></div>
        {list.length === 0 ? <Empty icon={<ListChecks size={22} />} title={filter === 'mine' ? '你还没有认领任务' : '没有任务'} desc={filter === 'mine' ? '去「待认领」里挑一个吧' : undefined} /> : (
          <ul className="divide-y divide-line">
            {list.map(t => { const a = s.members.find(m => m.id === t.assigneeId); return (
              <li key={t.id} className="group flex items-center gap-3 py-3">
                <button aria-label={t.done ? '标记未完成' : '标记完成'} onClick={() => set(t.id, k => { k.done = !k.done }, t.done ? undefined : '任务完成 🎉')} className="shrink-0">
                  {t.done ? <CheckCircle2 size={22} className="text-brand-600" /> : <Circle size={22} className="text-slate-300 hover:text-brand-400" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={cx('text-sm', t.done ? 'text-muted line-through' : 'font-medium text-ink')}>{t.title}</div>
                  {t.due && <div className="num text-[12px] text-muted">截止 {mmdd(t.due)}</div>}
                </div>
                {a ? (
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-line py-0.5 pl-0.5 pr-1 text-[12px] text-slate-700">
                    <Avatar m={a} size={22} />
                    <select aria-label="负责人" className="max-w-[4.5rem] bg-transparent outline-none" value={t.assigneeId ?? ''} onChange={e => set(t.id, k => { k.assigneeId = e.target.value || null })}>
                      <option value="">取消分配</option>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </label>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => { track('task_claim'); up(x => { const k = x.tasks.find(y => y.id === t.id)!; k.assigneeId = x.currentId; log(x, 'task', `认领了「${k.title}」`) }); toast('已认领') }}><UserPlus size={13} />认领</Button>
                )}
                <button aria-label="删除任务" onClick={() => up(x => { x.tasks = x.tasks.filter(y => y.id !== t.id) })} className="shrink-0 rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15} /></button>
              </li>
            ) })}
          </ul>
        )}
        <form onSubmit={e => { e.preventDefault(); add(title) }} className="mt-3 flex gap-2 border-t border-line pt-4">
          <input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} placeholder="添加一项准备，如：订火锅包间" />
          <Button type="submit" disabled={!title.trim()}><Plus size={15} />添加</Button>
        </form>
      </Card>

      <div className="space-y-5">
        <Card>
          <CardHead icon={<Sparkles size={18} />} title="智能建议" sub={`根据${d.name}的景点规则生成`} />
          {suggestions.length ? (
            <ul className="space-y-2">{suggestions.map(t => <li key={t} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[13px]"><span className="text-slate-700">{t}</span><Button size="sm" variant="secondary" onClick={() => { add(t); toast('已加入准备清单') }}><Plus size={13} />加入</Button></li>)}</ul>
          ) : <div className="text-[13px] text-muted">需要预约的景点都已加入清单 ✓</div>}
        </Card>
        <Card>
          <CardHead title="分工概览" />
          <div className="space-y-2.5">
            {s.members.map(m => { const mine = s.tasks.filter(t => t.assigneeId === m.id); if (!mine.length) return null; const ok = mine.filter(t => t.done).length; return (
              <div key={m.id} className="flex items-center gap-2.5 text-[13px]"><Avatar m={m} size={24} /><span className="w-14 truncate text-slate-700">{m.name}</span><Bar value={ok / mine.length} className="flex-1" /><span className="num w-8 text-right text-muted">{ok}/{mine.length}</span></div>
            ) })}
            {s.tasks.some(t => !t.assigneeId) && <div className="text-[12px] text-amber-700">还有 {s.tasks.filter(t => !t.assigneeId).length} 项无人负责</div>}
          </div>
        </Card>
      </div>
    </div>
  )
}
