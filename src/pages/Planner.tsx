import { useEffect, useMemo, useState } from 'react'
import { Star, Sparkles, PiggyBank, TrendingUp, Wand2, CalendarCheck, Plus, Check, Route as RouteIcon, SlidersHorizontal, Info } from 'lucide-react'
import { useApp, log } from '../store'
import { Card, CardHead, Button, Sheet, Segmented, Bar, yuan, useToast, cx } from '../components/ui'
import { dest, city } from '../data/destinations'
import { CATS, TIERS, optionById, type Cat, type Option, type Tier } from '../data/catalog'
import { routes, totals, optimize, insights, valueIds, toItems, slotList, slotMeta, sk, catRange, setCatTier, optionsFor, skeleton, defaultPlan, SLOTS, type SlotKey, type Slots } from '../utils/planner'
import { estimateTransport, pickTransport } from '../utils/pricing'
import { addDays, mmdd, weekday } from '../utils/date'
import { track } from '../utils/track'

const WD = ['日', '一', '二', '三', '四', '五', '六']
const CAT_ORDER: Cat[] = ['stay', 'food', 'sight', 'night', 'move']

export function TierChip({ t, className }: { t: Tier; className?: string }) {
  return <span className={cx('inline-flex shrink-0 items-center rounded-md px-1.5 py-px text-[11px] font-medium ring-1 ring-inset', TIERS[t].cls, className)}>{TIERS[t].name}</span>
}
const Rating = ({ r }: { r: number }) => <span className="num inline-flex items-center gap-0.5 text-[12px] text-amber-600"><Star size={11} className="fill-amber-400 text-amber-400" />{r.toFixed(1)}</span>

export default function Planner() {
  const { s, up } = useApp()
  const toast = useToast()
  const d = dest(s.destId)
  const n = s.members.length
  const me = s.members.find(m => m.id === s.currentId)!
  const start = s.locked?.startDate ?? s.startDate

  // 目的地变了就换成该地的经典路线
  useEffect(() => { if (!s.plan || s.plan.destId !== d.id) up(x => { x.plan = defaultPlan(d, n) }) }, [d.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const slots: Slots = s.plan?.destId === d.id ? s.plan.slots : defaultPlan(d, n).slots
  const setSlots = (next: Slots, routeId?: string) => up(x => { x.plan = { destId: d.id, slots: next, routeId } })

  const rs = useMemo(() => routes(d, n), [d, n])
  const t = totals(d, slots)
  const ins = insights(d, slots)
  const values = useMemo(() => valueIds(d), [d])
  const trans = pickTransport(estimateTransport(city(me.originId), city(d.cityId), start))
  const roundTrip = trans ? trans.price * 2 : 0
  const grand = t.total + roundTrip
  const [pick, setPick] = useState<{ day: number; key: SlotKey } | null>(null)
  const [caps, setCaps] = useState<Record<Cat, number> | null>(null)
  const capsNow = caps ?? t.byCat
  const routeId = s.plan?.routeId

  const top = slotList(d).map(({ day, key }) => ({ day, key, o: optionById(slots[sk(day, key)]) })).filter(x => x.o).sort((a, b) => b.o!.price - a.o!.price).slice(0, 3)

  return (
    <div className="space-y-5">
      {/* 预设路线 */}
      <Card>
        <CardHead icon={<RouteIcon size={18} />} title={`${d.name}经典路线 · 按预算排序`} sub="同一条大众动线（官方模板的景点顺序），吃住行用不同档位组合；点一下即套用，再按格子微调" />
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {rs.map(r => { const on = routeId === r.id; return (
            <button key={r.id} onClick={() => { setSlots(r.slots, r.id); setCaps(null); track('route_apply', { route: r.id }); toast(`已套用「${r.name}」`) }}
              className={cx('min-w-[180px] snap-start rounded-2xl border p-3.5 text-left transition sm:min-w-0', on ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500' : 'border-line hover:border-brand-200 hover:bg-slate-50')}>
              <div className="flex items-center justify-between gap-1">
                {r.tier ? <TierChip t={r.tier} /> : <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-50 px-1.5 py-px text-[11px] font-medium text-rose-600 ring-1 ring-inset ring-rose-100"><Sparkles size={10} />口碑</span>}
                {on && <Check size={15} className="text-brand-600" />}
              </div>
              <div className="mt-2 text-sm font-semibold text-ink">{r.name}</div>
              <div className="num mt-1 text-xl font-semibold tracking-tight text-ink">{yuan(r.t.total)}<span className="text-[11px] font-normal text-muted"> /人</span></div>
              <div className="mt-0.5 flex items-center gap-2"><Rating r={r.t.rating} /><span className="text-[11px] text-muted">{d.days} 天 · 不含往返</span></div>
              <p className="mt-2 line-clamp-2 text-[12px] text-slate-600">{r.desc}</p>
            </button>
          ) })}
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        {/* 拼图板 */}
        <Card className="min-w-0">
          <CardHead icon={<Wand2 size={18} />} title="预算拼图" sub="每一格都可以换：点格子 → 选档位。颜色代表档位" action={
            <div className="hidden items-center gap-2 sm:flex">{([1, 2, 3, 4] as Tier[]).map(x => <span key={x} className="flex items-center gap-1 text-[11px] text-muted"><i className={cx('h-2 w-2 rounded-full', TIERS[x].dot)} />{TIERS[x].name}</span>)}</div>
          } />

          {/* 桌面：矩阵 */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-separate border-spacing-1.5 text-left">
              <thead><tr><th className="w-16" />{Array.from({ length: d.days }).map((_, day) => { const date = addDays(start, day); return (
                <th key={day} className="pb-1 font-normal"><div className="text-[13px] font-semibold text-ink">Day {day + 1}</div><div className="num text-[11px] text-muted">{mmdd(date)} 周{WD[weekday(date)]} · {yuan(t.perDay[day])}</div></th>
              ) })}</tr></thead>
              <tbody>
                {SLOTS.map(m => (
                  <tr key={m.key}>
                    <td className="align-middle text-[12px] font-medium text-muted">{m.label}</td>
                    {Array.from({ length: d.days }).map((_, day) => {
                      const exists = slotList(d).some(c => c.day === day && c.key === m.key)
                      return <td key={day} className="align-top">{exists ? <Tile o={optionById(slots[sk(day, m.key)])} value={values} empty={day === 0 && m.key === 'am' ? '抵达 · 入住' : '自由活动'} onClick={() => setPick({ day, key: m.key })} /> : <div className="flex h-[66px] items-center justify-center rounded-xl text-[11px] text-slate-300">返程</div>}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 移动：按天 */}
          <div className="space-y-4 lg:hidden">
            {Array.from({ length: d.days }).map((_, day) => { const date = addDays(start, day); return (
              <div key={day}>
                <div className="mb-2 flex items-baseline justify-between"><span className="text-[13px] font-semibold text-ink">Day {day + 1} <span className="font-normal text-muted">{mmdd(date)} 周{WD[weekday(date)]}</span></span><span className="num text-[13px] font-medium text-ink">{yuan(t.perDay[day])}</span></div>
                <div className="grid grid-cols-2 gap-2">
                  {slotList(d).filter(c => c.day === day).map(({ key }) => (
                    <div key={key}><div className="mb-1 text-[11px] text-muted">{slotMeta(key).label}</div><Tile o={optionById(slots[sk(day, key)])} value={values} empty={day === 0 && key === 'am' ? '抵达 · 入住' : '自由活动'} onClick={() => setPick({ day, key })} /></div>
                  ))}
                </div>
              </div>
            ) })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="flex items-start gap-1.5 text-[12px] text-muted"><Info size={14} className="mt-px shrink-0" />口碑为示例评分，接入大众点评 / 美团口碑后替换；价格为人均参考价。</p>
            <Button onClick={() => { if (confirm('用当前拼图生成日程？会替换「日程」里的现有安排')) { up(x => { x.items = toItems(d, slots); log(x, 'trip', `按「${rs.find(r => r.id === routeId)?.name ?? '自定义'}」方案生成了日程（人均 ${yuan(t.total)}）`) }); track('plan_apply'); toast('已生成日程，去「日程」看看') } }}><CalendarCheck size={16} />生成日程</Button>
          </div>
        </Card>

        {/* 预算面板 */}
        <div className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
          <Card>
            <div className="text-[12px] text-muted">拼图人均（{d.days} 天，吃住玩行）</div>
            <div className="num mt-1 text-3xl font-semibold tracking-tight text-ink">{yuan(t.total)}</div>
            <div className="mt-1 flex items-center gap-2 text-[12px] text-muted"><Rating r={t.rating} />平均口碑 · {t.count} 项</div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[13px]">
              <div className="flex justify-between"><span className="text-muted">+ 往返交通（{city(me.originId).name}出发，{trans?.label.split(' ')[0] ?? '本地'}）</span><span className="num text-ink">{yuan(roundTrip)}</span></div>
              <div className="mt-1.5 flex justify-between font-semibold"><span className="text-ink">我的全程人均</span><span className="num text-ink">{yuan(grand)}</span></div>
              <Bar value={grand / Math.max(1, me.budgetMax)} className="mt-2" color={grand > me.budgetMax ? 'bg-rose-500' : 'bg-brand-500'} />
              <div className={cx('mt-1.5 text-[12px]', grand > me.budgetMax ? 'text-rose-600' : 'text-emerald-600')}>{grand > me.budgetMax ? `超出我的预算上限 ${yuan(grand - me.budgetMax)}` : `在我的预算内，还剩 ${yuan(me.budgetMax - grand)}`}</div>
            </div>
          </Card>

          <Card>
            <CardHead icon={<PiggyBank size={18} />} title="钱花在哪" />
            <div className="flex h-3 overflow-hidden rounded-full">{CAT_ORDER.map(c => <div key={c} style={{ width: `${(t.byCat[c] / Math.max(1, t.total)) * 100}%`, background: CATS[c].color }} title={CATS[c].name} />)}</div>
            <ul className="mt-3 space-y-1.5 text-[13px]">
              {CAT_ORDER.map(c => <li key={c} className="flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: CATS[c].color }} /><span className="flex-1 text-slate-700">{CATS[c].name}</span><span className="num text-muted">{Math.round((t.byCat[c] / Math.max(1, t.total)) * 100)}%</span><span className="num w-16 text-right font-medium text-ink">{yuan(t.byCat[c])}</span></li>)}
            </ul>
            <div className="mt-4 border-t border-line pt-3">
              <div className="mb-1.5 text-[12px] font-medium text-muted">最大的三笔</div>
              {top.map(x => <div key={x.day + x.key} className="flex items-center justify-between gap-2 py-1 text-[13px]"><span className="min-w-0 truncate text-slate-700">D{x.day + 1} {slotMeta(x.key).label} · {x.o!.name}</span><span className="num shrink-0 font-medium text-ink">{yuan(x.o!.price)}</span></div>)}
            </div>
          </Card>

          <Card>
            <CardHead icon={<SlidersHorizontal size={18} />} title="按类别调预算" sub="拖动每类的预算，系统在预算内挑口碑最高的组合" />
            <div className="space-y-4">
              {CAT_ORDER.map(c => {
                const [lo, hi] = catRange(d, slots, c)
                if (hi <= 0) return null
                const v = Math.min(hi, Math.max(lo, capsNow[c]))
                return (
                  <div key={c}>
                    <div className="flex items-center justify-between text-[13px]"><span className="font-medium text-ink">{CATS[c].name}</span><span className="num text-muted">{yuan(t.byCat[c])}{caps && caps[c] !== t.byCat[c] && <span className="text-brand-700"> → {yuan(v)}</span>}</span></div>
                    <input aria-label={`${CATS[c].name}预算`} type="range" min={lo} max={hi} step={10} value={v} onChange={e => setCaps({ ...capsNow, [c]: +e.target.value })} className="mt-1.5 w-full accent-[#137e6f]" />
                    <div className="flex items-center justify-between">
                      <span className="num text-[11px] text-muted">{yuan(lo)}</span>
                      <div className="flex gap-1">{([1, 2, 3, 4] as Tier[]).map(x => <button key={x} title={`${CATS[c].name}全部换成${TIERS[x].name}档`} onClick={() => { setSlots(setCatTier(d, slots, c, x, n)); setCaps(null); track('cat_tier', { cat: c, tier: x }) }} className={cx('rounded-md px-1.5 py-px text-[11px] ring-1 ring-inset transition hover:opacity-80', TIERS[x].cls)}>{TIERS[x].short}</button>)}</div>
                      <span className="num text-[11px] text-muted">{yuan(hi)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            <Button className="mt-4 w-full" disabled={!caps} onClick={() => { setSlots(optimize(d, slots, capsNow)); setCaps(null); track('plan_optimize'); toast('已按分类预算重新搭配') }}><Wand2 size={15} />按分类预算重新配</Button>
          </Card>

          {(ins.save.length > 0 || ins.up.length > 0) && (
            <Card>
              <CardHead icon={<TrendingUp size={18} />} title="花得值不值" />
              {ins.save.length > 0 && <div className="mb-1.5 text-[12px] font-medium text-emerald-700">可以省</div>}
              <ul className="space-y-2">{ins.save.map(x => <Advice key={'s' + x.key} x={x} kind="save" onApply={() => { setSlots({ ...slots, [x.key]: x.to.id }); toast(`已替换，省 ${yuan(-x.delta)}`) }} />)}</ul>
              {ins.up.length > 0 && <div className="mb-1.5 mt-4 text-[12px] font-medium text-violet-700">值得加钱</div>}
              <ul className="space-y-2">{ins.up.map(x => <Advice key={'u' + x.key} x={x} kind="up" onApply={() => { setSlots({ ...slots, [x.key]: x.to.id }); toast('已升级') }} />)}</ul>
            </Card>
          )}
        </div>
      </div>

      <OptionSheet cell={pick} onClose={() => setPick(null)} slots={slots} values={values} onPick={(o) => { if (pick) setSlots({ ...slots, [sk(pick.day, pick.key)]: o?.id ?? null }); setPick(null) }} />
    </div>
  )
}

function Tile({ o, onClick, value, empty }: { o?: Option; onClick: () => void; value: Set<string>; empty: string }) {
  if (!o) return <button onClick={onClick} className="flex h-[66px] w-full items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 text-[12px] text-muted transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"><Plus size={13} />{empty}</button>
  return (
    <button onClick={onClick} className="group relative flex h-[66px] w-full flex-col justify-between overflow-hidden rounded-xl border border-line bg-white py-2 pl-3 pr-2 text-left transition hover:border-brand-300 hover:shadow-card">
      <span className={cx('absolute inset-y-0 left-0 w-1', TIERS[o.tier].dot)} />
      <span className="line-clamp-1 text-[12.5px] font-medium leading-snug text-ink">{o.name}</span>
      <span className="flex items-center justify-between gap-1">
        <span className="num text-[12px] font-semibold text-ink">{o.price ? yuan(o.price) : '免费'}</span>
        <span className="flex items-center gap-1">{value.has(o.id) && <span className="rounded bg-rose-50 px-1 text-[10px] font-medium text-rose-600">超值</span>}<Rating r={o.rating} /></span>
      </span>
    </button>
  )
}

function Advice({ x, kind, onApply }: { x: ReturnType<typeof insights>['save'][number]; kind: 'save' | 'up'; onApply: () => void }) {
  return (
    <li className={cx('rounded-xl p-3 text-[12.5px]', kind === 'save' ? 'bg-emerald-50/70' : 'bg-violet-50/70')}>
      <div className="text-slate-700">D{x.day + 1} {slotMeta(x.slot).label}：<span className="text-muted line-through">{x.from.name}</span> → <b className="text-ink">{x.to.name}</b>{x.times && x.times > 1 ? <span className="text-muted">（共 {x.times} 处可换）</span> : null}</div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className={cx('num font-medium', kind === 'save' ? 'text-emerald-700' : 'text-violet-700')}>{kind === 'save' ? `省 ${yuan(-x.delta)}，口碑 ${x.dr >= 0 ? '不降' : `仅降 ${(-x.dr).toFixed(1)}`}` : `多花 ${yuan(x.delta)}，口碑 +${x.dr.toFixed(1)}`}</span>
        <Button size="sm" variant="secondary" onClick={onApply}>{kind === 'save' ? '换' : '升级'}</Button>
      </div>
    </li>
  )
}

function OptionSheet({ cell, onClose, slots, values, onPick }: { cell: { day: number; key: SlotKey } | null; onClose: () => void; slots: Slots; values: Set<string>; onPick: (o: Option | null) => void }) {
  const { s } = useApp()
  const d = dest(s.destId)
  const [tier, setTier] = useState<'all' | '1' | '2' | '3' | '4'>('all')
  if (!cell) return null
  const meta = slotMeta(cell.key)
  const cur = optionById(slots[sk(cell.day, cell.key)])
  const base = cur?.poiId ?? (meta.cat === 'sight' ? (cell.key === 'am' ? skeleton(d)[cell.day].am : skeleton(d)[cell.day].pm) : null)
  const all = optionsFor(d, meta.cat).filter(o => tier === 'all' || o.tier === +tier).sort((a, b) => a.tier - b.tier || a.price - b.price)
  const groups = meta.cat === 'sight' && base
    ? [{ title: '同一景点的不同玩法', xs: all.filter(o => o.poiId === base) }, { title: '换个景点', xs: all.filter(o => o.poiId !== base) }]
    : [{ title: '', xs: all }]
  return (
    <Sheet open onClose={() => { setTier('all'); onClose() }} title={`Day ${cell.day + 1} · ${meta.label}`} wide>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Segmented value={tier} onChange={setTier} items={[{ value: 'all', label: '全部' }, ...([1, 2, 3, 4] as Tier[]).map(x => ({ value: String(x) as '1', label: TIERS[x].name }))]} />
        <span className="text-[12px] text-muted">价格单位：{CATS[meta.cat].unit}</span>
      </div>
      {groups.map(g => g.xs.length > 0 && (
        <div key={g.title} className="mb-4">
          {g.title && <div className="mb-2 text-[12px] font-medium text-muted">{g.title}</div>}
          <ul className="space-y-2">
            {g.xs.map(o => { const on = cur?.id === o.id, delta = o.price - (cur?.price ?? 0); return (
              <li key={o.id}>
                <button onClick={() => { setTier('all'); onPick(o) }} className={cx('flex w-full items-center gap-3 rounded-xl border p-3 text-left transition', on ? 'border-brand-500 bg-brand-50/60' : 'border-line hover:border-brand-200 hover:bg-slate-50')}>
                  <span className={cx('h-10 w-1 shrink-0 rounded-full', TIERS[o.tier].dot)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">{o.name}<TierChip t={o.tier} />{values.has(o.id) && <span className="rounded bg-rose-50 px-1.5 text-[11px] font-medium text-rose-600">超值</span>}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[12px] text-muted"><Rating r={o.rating} />{o.desc && <span className="truncate">{o.desc}</span>}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="num text-sm font-semibold text-ink">{o.price ? yuan(o.price) : '免费'}</div>
                    {cur && !on && <div className={cx('num text-[11px]', delta > 0 ? 'text-rose-600' : delta < 0 ? 'text-emerald-600' : 'text-muted')}>{delta > 0 ? `+${yuan(delta)}` : delta < 0 ? `-${yuan(-delta)}` : '同价'}</div>}
                    {on && <div className="text-[11px] font-medium text-brand-700">当前</div>}
                  </div>
                </button>
              </li>
            ) })}
          </ul>
        </div>
      ))}
      {meta.cat !== 'stay' && meta.cat !== 'move' && <Button variant="secondary" className="w-full" onClick={() => { setTier('all'); onPick(null) }}>留空（自由活动，¥0）</Button>}
    </Sheet>
  )
}
