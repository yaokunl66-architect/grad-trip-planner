import { Gauge, BarChart3, PieChart, LineChart as LineIcon, CalendarRange, Users, Train, Layers } from 'lucide-react'
import { useApp } from '../store'
import { useNav } from '../nav'
import { Card, CardHead, PageHead, Bar, Button, yuan, cx } from '../components/ui'
import { GroupedBars, LineChart, Donut, StackedBars, HBars, Gantt, Legend, SERIES } from '../components/charts'
import PoolCard from '../components/PoolCard'
import { dest } from '../data/destinations'
import { CATS, optionById, type Cat } from '../data/catalog'
import { totals, slotList, sk } from '../utils/planner'
import { planVsActual, cumulative, roundTrips, ganttRows, KIND_COLOR } from '../utils/analytics'
import { isSpend, ledgerRows, poolStats } from '../utils/pool'
import { diffDays } from '../utils/date'

const ORDER: Cat[] = ['stay', 'food', 'sight', 'night', 'move']

/** 数据看板：把团队关心的数字和走势放在一屏 */
export default function Dashboard() {
  const { s } = useApp()
  const { go } = useNav()
  const d = dest(s.destId)
  const n = s.members.length
  const plan = s.plan?.destId === d.id ? totals(d, s.plan.slots) : null
  const trips = roundTrips(s)
  const avgTrip = trips.reduce((a, t) => a + t.cost, 0) / Math.max(1, n)
  const spend = s.expenses.filter(isSpend)
  const spent = spend.reduce((a, e) => a + e.amount, 0)
  const pool = poolStats(s)
  const confirmed = s.members.filter(m => m.confirmed).length
  const tasksDone = s.tasks.filter(t => t.done).length
  const countdown = diffDays(new Date().toISOString().slice(0, 10), s.locked?.startDate ?? s.startDate)
  const cum = cumulative(s)
  const rows = ledgerRows(s)
  const perDay = Array.from({ length: d.days }, (_, day) => ({ label: `D${day + 1}`, parts: ORDER.map(c => slotList(d).filter(x => x.day === day).map(x => optionById(s.plan?.slots[sk(x.day, x.key)])).filter(o => o?.cat === c).reduce((a, o) => a + (o?.price ?? 0), 0)) }))
  const planTotal = (plan?.total ?? 0) + avgTrip
  const kpis = [
    { k: '距出发', v: countdown > 0 ? `${countdown} 天` : '进行中', h: s.locked ? `${d.name} ${d.days} 天` : '未定案' },
    { k: '确认参加', v: `${confirmed}/${n}`, h: `${Math.round((confirmed / n) * 100)}%`, bar: confirmed / n },
    { k: '计划人均', v: yuan(Math.round(planTotal)), h: `拼图 ${yuan(plan?.total ?? 0)} + 往返均 ${yuan(Math.round(avgTrip))}` },
    { k: '已花人均', v: yuan(Math.round(spent / n)), h: plan ? `占拼图计划 ${Math.round((spent / n / Math.max(1, plan.total)) * 100)}%` : `${spend.length} 笔`, bar: plan ? spent / n / Math.max(1, plan.total) : undefined },
    { k: '资金池余额', v: pool ? yuan(pool.balance) : '未开启', h: pool ? (pool.projected < 0 ? `按计划预计差 ${yuan(Math.round(-pool.projected))}` : `已交 ${yuan(pool.deposited)} / ${yuan(pool.target)}`) : '可在账本开启', tone: pool && pool.projected < 0 ? 'rose' : undefined },
    { k: '行前准备', v: `${tasksDone}/${s.tasks.length}`, h: '任务完成', bar: s.tasks.length ? tasksDone / s.tasks.length : 0 },
  ]

  return (
    <div className="space-y-5">
      <PageHead title="数据看板" sub={`${s.trip.name} · ${d.name} · ${n} 人 · 悬停图表查看明细`} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(x => (
          <Card key={x.k} className="!p-4">
            <div className="text-[12px] text-muted">{x.k}</div>
            <div className={cx('num mt-1 truncate text-xl font-semibold tracking-tight', x.tone === 'rose' ? 'text-rose-600' : 'text-ink')}>{x.v}</div>
            {x.bar != null && <Bar value={x.bar} className="mt-2" color={x.bar > 1 ? 'bg-rose-500' : 'bg-brand-500'} />}
            <div className="mt-1 truncate text-[11px] text-muted">{x.h}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHead icon={<BarChart3 size={18} />} title="预算 vs 实际（全团，按类别）" sub="计划 = 预算拼图人均 × 人数；实际 = 账本消费" />
          <GroupedBars groups={planVsActual(s)} series={[{ name: '计划', color: SERIES[0] }, { name: '实际', color: SERIES[1] }]} />
        </Card>
        <Card className="min-w-0">
          <CardHead icon={<PieChart size={18} />} title="计划人均花在哪" sub="来自预算拼图" action={<Button size="sm" variant="ghost" onClick={() => go('trip')}>调整</Button>} />
          {plan ? <Donut stack size={150} items={ORDER.map(c => ({ label: CATS[c].name, value: plan.byCat[c], color: CATS[c].color }))} center={<div className="num text-base font-semibold text-ink">{yuan(plan.total)}</div>} sub="人均" /> : <div className="text-[13px] text-muted">还没有拼图方案</div>}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHead icon={<LineIcon size={18} />} title="累计支出走势" sub="实际累计 vs 计划累计；红线 = Σ(每人预算上限 − 各自往返交通)" />
          <LineChart labels={cum.labels} series={[{ name: '计划累计', color: SERIES[0], values: cum.planned }, { name: '实际累计', color: SERIES[1], values: cum.actual, area: true }]} refLine={{ value: cum.budget, label: '现场预算上限' }} />
        </Card>
        <div className="min-w-0"><PoolCard compact /></div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0">
          <CardHead icon={<Layers size={18} />} title="每天计划人均" sub="按类别堆叠，看哪天最花钱" />
          <StackedBars groups={perDay} keys={ORDER.map(c => ({ name: CATS[c].name, color: CATS[c].color }))} />
        </Card>
        <Card className="min-w-0">
          <CardHead icon={<Users size={18} />} title="每人垫付 vs 应摊" sub="垫付多的人最需要尽快结算" />
          <HBars rows={s.members.map((m, i) => ({ key: m.id, label: m.name, highlight: m.id === s.currentId, values: [rows[i].personal + rows[i].deposited, rows[i].owed] }))} series={[{ name: '已付（垫付 + 交池）', color: SERIES[0] }, { name: '应摊', color: SERIES[1] }]} />
        </Card>
        <Card className="min-w-0">
          <CardHead icon={<Train size={18} />} title="每人往返交通" sub="按各自出发城市测算，帮大家理解预算差异" />
          <HBars rows={s.members.map(m => { const t = trips.find(x => x.id === m.id)!; return { key: m.id, label: <span>{m.name}<span className="ml-1 text-[11px] text-muted">{t.city}</span></span>, highlight: m.id === s.currentId, values: [t.cost] } })} series={[{ name: '往返参考价', color: SERIES[2] }]} />
        </Card>
      </div>

      <Card>
        <CardHead icon={<CalendarRange size={18} />} title="行程甘特图" sub="每天一行，横轴为时刻；悬停查看安排" action={<Button size="sm" variant="ghost" onClick={() => go('trip', 'plan')}>编辑日程</Button>} />
        <div className="-mx-1 overflow-x-auto"><div className="min-w-[640px] px-1"><Gantt rows={ganttRows(s)} /></div></div>
        <Legend className="mt-3" items={[{ label: '景点', color: KIND_COLOR.sight }, { label: '餐饮', color: KIND_COLOR.food }, { label: '夜游', color: KIND_COLOR.night }, { label: '其他', color: KIND_COLOR.other }]} />
      </Card>

      <p className="flex items-center gap-1.5 text-[12px] text-muted"><Gauge size={14} />计划数据来自「行程 → 预算拼图」，实际数据来自「账本」；所有图表随记账实时更新。</p>
    </div>
  )
}
