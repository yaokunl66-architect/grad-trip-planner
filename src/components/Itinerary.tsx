import { Map, Plus, Trash2, RotateCcw, Lock } from 'lucide-react'
import type { Item, State } from '../types'
import { Badge, Btn, Card, H2, inputCls, yuan } from './ui'
import { DESTS, makeItems } from '../data/mock'
import { addDays, mmdd, weekday } from '../utils/date'
import { budgetOverlap } from '../utils/overlap'
import { uid } from '../store'
import { track } from '../utils/track'

type Props = { s: State; up: (fn: (d: State) => void) => void }
const WD = ['日', '一', '二', '三', '四', '五', '六']

export default function Itinerary({ s, up }: Props) {
  const dest = DESTS.find(d => d.id === s.destId) ?? DESTS[0]
  const nDays = Math.max(1, ...s.items.map(i => i.day + 1))
  const perPerson = s.items.reduce((a, i) => a + (Number(i.cost) || 0), 0)
  const b = budgetOverlap(s.members)
  const edit = (id: string, patch: Partial<Item>) => up(d => { Object.assign(d.items.find(i => i.id === id)!, patch) })
  const sorted = (day: number) => s.items.filter(i => i.day === day).sort((a, b) => a.time.localeCompare(b.time))

  return (
    <div className="space-y-4">
      <Card>
        <H2 icon={<Map size={18} />} title="统一行程" sub="选目的地自动套用热门模板，再按需增删改；每项费用为人均，自动汇总" />
        {s.locked
          ? <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700"><Lock size={14} />目的地与出发日已定案，如需更改请团长在「意向对齐」解除定案</div>
          : <div className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700">📝 行程草稿：尚未定案，可先排着看，定案后自动锁定目的地与日期</div>}
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <select disabled={!!s.locked} className={inputCls + ' disabled:bg-slate-50 disabled:text-slate-500'} value={s.destId} onChange={e => { const id = e.target.value; if (confirm('切换目的地将用新模板替换当前行程，继续？')) up(d => { d.destId = id; d.items = makeItems(id) }) }}>
            {DESTS.map(d => <option key={d.id} value={d.id}>{d.emoji} {d.name}（模板 {d.days} 天）</option>)}
          </select>
          <input type="date" disabled={!!s.locked} className={inputCls + ' disabled:bg-slate-50 disabled:text-slate-500'} value={s.startDate} onChange={e => e.target.value && up(d => { d.startDate = e.target.value })} />
          <Btn kind="ghost" onClick={() => confirm('恢复为模板行程？') && up(d => { d.items = makeItems(d.destId) })}><RotateCcw size={14} />恢复模板</Btn>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-cyan-50 p-2"><div className="text-xs text-slate-500">行程</div><div className="font-bold text-cyan-700">{mmdd(s.startDate)}–{mmdd(addDays(s.startDate, nDays - 1))}</div></div>
          <div className="rounded-xl bg-amber-50 p-2"><div className="text-xs text-slate-500">人均预估（不含大交通）</div><div className="font-bold text-amber-700">{yuan(perPerson)}</div></div>
          <div className="rounded-xl bg-emerald-50 p-2"><div className="text-xs text-slate-500">团队预算区间</div><div className="font-bold text-emerald-700">¥{b.lo}–{b.hi}</div></div>
        </div>
        <p className="mt-2 text-xs text-slate-500">参考人均总价 {yuan(dest.costPerPerson)}（含住宿与往返交通）{perPerson <= b.hi ? <Badge tone="green">活动开销在预算内</Badge> : <Badge tone="rose">活动开销超出预算上限</Badge>}</p>
      </Card>

      {Array.from({ length: nDays }).map((_, day) => {
        const date = addDays(s.startDate, day)
        const items = sorted(day)
        const dayCost = items.reduce((a, i) => a + (Number(i.cost) || 0), 0)
        return (
          <Card key={day}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="font-bold text-slate-800">Day {day + 1} <span className="ml-1 text-sm font-normal text-slate-500">{mmdd(date)} 周{WD[weekday(date)]}</span></div>
              <Badge tone="amber">人均 {yuan(dayCost)}</Badge>
            </div>
            <div className="space-y-2">
              {items.map(i => (
                <div key={i.id} className="grid grid-cols-[4.5rem_1fr_auto] items-start gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-[5rem_1fr_1fr_6rem_auto]">
                  <input type="time" className={inputCls + ' px-1'} value={i.time} onChange={e => edit(i.id, { time: e.target.value })} />
                  <input className={inputCls} value={i.place} placeholder="地点" onChange={e => edit(i.id, { place: e.target.value })} />
                  <button aria-label="删除" className="row-span-1 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 sm:order-last" onClick={() => { track('item_delete'); up(d => { d.items = d.items.filter(x => x.id !== i.id) }) }}><Trash2 size={15} /></button>
                  <input className={inputCls + ' col-span-2 sm:col-span-1'} value={i.activity} placeholder="活动" onChange={e => edit(i.id, { activity: e.target.value })} />
                  <label className="relative block"><span className="pointer-events-none absolute left-2 top-1.5 text-sm text-slate-400">¥</span>
                    <input type="number" min={0} className={inputCls + ' pl-5'} value={i.cost} onChange={e => edit(i.id, { cost: Math.max(0, +e.target.value) })} /></label>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Btn kind="ghost" onClick={() => { track('item_add'); up(d => { d.items.push({ id: uid(), day, time: '12:00', place: '', activity: '', cost: 0 }) }) }}><Plus size={14} />添加行程项</Btn>
              {items.length === 0 && nDays > 1 && day === nDays - 1 && <Btn kind="danger" onClick={() => up(d => { d.items = d.items.filter(x => x.day < day) })}>删除这一天</Btn>}
            </div>
          </Card>
        )
      })}
      <Btn kind="ghost" className="w-full" onClick={() => up(d => { d.items.push({ id: uid(), day: nDays, time: '10:00', place: '自由活动', activity: '待定', cost: 0 }) })}><Plus size={14} />增加一天</Btn>
    </div>
  )
}
