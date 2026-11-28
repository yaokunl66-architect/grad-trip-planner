import { Landmark, CalendarCheck2, Vote, CheckSquare, HandCoins, Flag, BellRing, ListTodo, ChevronRight, UserPlus, CircleCheck, Circle, Activity as ActivityIcon, CloudSun, PieChart, Info, ArrowRight, MapPin } from 'lucide-react'
import { useApp, copyText, log } from '../store'
import { useNav } from '../nav'
import { Card, CardHead, Button, AvatarStack, Avatar, Bar, Stat, yuan, ago, useToast, cx } from '../components/ui'
import Cover from '../components/Cover'
import { TripWeather } from '../components/Weather'
import { dest, city } from '../data/destinations'
import { steps, todos, type Todo } from '../utils/progress'
import { costFor } from '../utils/pricing'
import { totals } from '../utils/planner'
import { isSpend } from '../utils/pool'
import { balances, settle } from '../utils/settle'
import { addDays, diffDays, mmdd } from '../utils/date'
import { inviteText, reminderText } from '../utils/share'
import { track } from '../utils/track'

const TODO_ICON = { vote: Vote, rsvp: CalendarCheck2, task: CheckSquare, claim: ListTodo, pay: HandCoins, lock: Flag, remind: BellRing, deposit: Landmark }

export default function Home() {
  const { s, up } = useApp()
  const { go } = useNav()
  const toast = useToast()
  const me = s.members.find(m => m.id === s.currentId)!
  const d = dest(s.locked?.destId ?? s.destId)
  const start = s.locked?.startDate ?? s.startDate
  const today = new Date().toISOString().slice(0, 10)
  const countdown = diffDays(today, start)
  const confirmed = s.members.filter(m => m.confirmed)
  const list = steps(s)
  const doneN = list.filter(x => x.done).length
  const my = todos(s)
  const cost = costFor(me, d, s.members.length, start, s.locked ? s.items : undefined)
  const spend = balances(s.members, s.expenses.filter(isSpend)).find(b => b.id === me.id)
  const remain = balances(s.members, s.expenses).find(b => b.id === me.id)
  const total = s.expenses.filter(isSpend).reduce((a, e) => a + e.amount, 0)
  const pendingTransfers = settle(balances(s.members, s.expenses)).length

  const copy = async (text: string, msg: string, ev: string) => { if (await copyText(text)) { track(ev); toast(msg) } }
  const act = (t: Todo) => {
    if (t.kind === 'rsvp') { up(x => { x.members.find(m => m.id === me.id)!.confirmed = true; log(x, 'rsvp', '确认参加') }); track('rsvp', { confirmed: true }); toast('已确认参加，团长会收到提醒') }
    else if (t.kind === 'remind') copy(reminderText(s), '提醒文案已复制，发到群里吧', 'reminder_copy')
    else if (t.kind === 'task' && t.ref) { up(x => { const k = x.tasks.find(y => y.id === t.ref)!; k.done = true; log(x, 'task', `完成了「${k.title}」`) }); track('task_done'); toast('任务已完成') }
    else go(t.page)
  }
  const ctaLabel = (t: Todo) => ({ rsvp: '确认参加', remind: '复制提醒', task: '标记完成', claim: '去认领', pay: '去结算', vote: '去投票', lock: '去定案', deposit: '去交款' }[t.kind])
  // 有预算拼图方案时，用方案的真实组合；否则用目的地估算
  const pt = s.plan?.destId === d.id ? totals(d, s.plan.slots) : null
  const seg = pt ? [
    { k: '往返交通', v: cost.transport, c: 'bg-brand-500' }, { k: '住宿', v: pt.byCat.stay, c: 'bg-sky-400' }, { k: '餐饮', v: pt.byCat.food, c: 'bg-amber-400' },
    { k: '门票', v: pt.byCat.sight, c: 'bg-teal-400' }, { k: '夜生活', v: pt.byCat.night, c: 'bg-violet-400' }, { k: '市内交通', v: pt.byCat.move, c: 'bg-slate-400' },
  ] : [
    { k: '往返交通', v: cost.transport, c: 'bg-brand-500' }, { k: '住宿', v: cost.lodging, c: 'bg-sky-400' },
    { k: '门票活动', v: cost.activities, c: 'bg-amber-400' }, { k: '吃喝市内', v: cost.local, c: 'bg-violet-400' },
  ]
  const myTotal = seg.reduce((a, x) => a + x.v, 0)

  return (
    <div className="space-y-5">
      {/* Hero */}
      <Cover d={d} className="h-[340px] rounded-3xl sm:h-[300px]">
        <div className="flex h-full flex-col justify-between p-5 text-white sm:p-7">
          <div className="flex items-start justify-between gap-3">
            {s.locked ? <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[12px] font-medium backdrop-blur"><CircleCheck size={14} />已定案</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/90 px-3 py-1 text-[12px] font-semibold text-amber-950">目的地投票中</span>}
            {d.credit && <a href={d.credit.source} target="_blank" rel="noreferrer" className="hidden text-[10px] text-white/60 hover:text-white sm:inline">© {d.credit.author} · {d.credit.license}</a>}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-white/85">{s.trip.name}</div>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{s.locked ? d.name : '去哪儿还没定'}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/90">
                {s.locked && <span className="inline-flex items-center gap-1"><MapPin size={14} />{d.province} · {mmdd(start)}–{mmdd(addDays(start, d.days - 1))} · {d.days} 天</span>}
                <span>{countdown > 0 ? <>距出发 <b className="num text-lg">{countdown}</b> 天</> : countdown === 0 ? '今天出发' : '旅途中 / 已返程'}</span>
              </div>
            </div>
            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="flex items-center gap-2"><AvatarStack members={s.members} size={30} max={6} /><span className="text-[13px] text-white/90">{confirmed.length}/{s.members.length} 已确认</span></div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => copy(inviteText(s), '邀请文案已复制，粘贴到微信群', 'invite_copy')}><UserPlus size={15} />邀请同学</Button>
                <Button size="sm" onClick={() => go(s.locked ? 'trip' : 'dest')}>{s.locked ? '查看行程' : '去投票'}<ArrowRight size={15} /></Button>
              </div>
            </div>
          </div>
        </div>
      </Cover>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {/* 我的待办 */}
          <Card>
            <CardHead icon={<ListTodo size={18} />} title={<>我的待办 {my.length > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[11px] font-semibold text-white">{my.length}</span>}</>} sub={`以「${me.name}」${me.role === 'leader' ? '（团长）' : ''}身份查看 · 可在右上角切换`} />
            {my.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"><CircleCheck size={20} />你的事都办完了，等着出发吧！</div>
            ) : (
              <ul className="divide-y divide-line">
                {my.map(t => { const I = TODO_ICON[t.kind]; return (
                  <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.kind === 'pay' ? 'bg-rose-50 text-rose-600' : t.kind === 'rsvp' || t.kind === 'lock' ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-600')}><I size={19} /></div>
                    <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-ink">{t.title}</div>{t.desc && <div className="truncate text-[12px] text-muted">{t.desc}</div>}</div>
                    <Button size="sm" variant={t.kind === 'rsvp' || t.kind === 'pay' ? 'primary' : 'secondary'} onClick={() => act(t)}>{ctaLabel(t)}</Button>
                  </li>
                ) })}
              </ul>
            )}
          </Card>

          {/* 成团进度 */}
          <Card>
            <CardHead title="成团进度" sub={`北极星：成行（定案且 ≥3 人确认）${s.locked && confirmed.length >= 3 ? ' · 已达成' : ''}`} action={<span className="num text-sm text-muted"><b className="text-ink">{doneN}</b> / {list.length}</span>} />
            <Bar value={doneN / list.length} />
            <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {list.map((x, i) => (
                <li key={x.key}>
                  <button onClick={() => go(x.page)} className={cx('w-full rounded-xl border p-2.5 text-left transition hover:border-brand-200 hover:bg-brand-50/40', !x.done && list.findIndex(y => !y.done) === i ? 'border-amber-300 bg-amber-50/60' : 'border-line')}>
                    <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">{x.done ? <CircleCheck size={15} className="text-brand-600" /> : <Circle size={15} className="text-slate-300" />}{x.title}</div>
                    <div className="num mt-1 truncate text-[11px] text-muted">{x.detail}</div>
                  </button>
                </li>
              ))}
            </ol>
          </Card>

          {/* 团动态 */}
          <Card>
            <CardHead icon={<ActivityIcon size={18} />} title="团动态" />
            <ul className="space-y-3.5">
              {s.activity.slice(0, 7).map(a => { const m = s.members.find(x => x.id === a.actorId); return (
                <li key={a.id} className="flex items-start gap-3">
                  {m ? <Avatar m={m} size={30} /> : <div className="h-[30px] w-[30px] rounded-full bg-slate-200" />}
                  <div className="min-w-0 flex-1 text-sm"><span className="font-medium text-ink">{m?.name ?? '已退出成员'}</span> <span className="text-slate-600">{a.text}</span><div className="text-[12px] text-muted">{ago(a.ts)}</div></div>
                </li>
              ) })}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHead icon={<CloudSun size={18} />} title={`${d.name}出行天气`} sub={s.locked ? `${mmdd(start)}–${mmdd(addDays(start, d.days - 1))}` : '按当前候选日期'} />
            <TripWeather lat={city(d.cityId).lat} lng={city(d.cityId).lng} start={start} days={d.days} compact />
          </Card>

          <Card>
            <CardHead icon={<PieChart size={18} />} title="我的人均花费" sub={`从${city(me.originId).name}出发 · ${pt ? '按预算拼图方案' : '估算'}`} action={<Button variant="ghost" size="sm" onClick={() => go('trip')}>调预算<ChevronRight size={14} /></Button>} />
            <div className="num text-3xl font-semibold tracking-tight text-ink">{yuan(myTotal)}</div>
            <div className="mt-1 text-[13px]">{myTotal <= me.budgetMax ? <span className="text-emerald-600">在你的预算 {yuan(me.budgetMin)}–{yuan(me.budgetMax)} 内</span> : <span className="text-rose-600">超出你的预算上限 {yuan(myTotal - me.budgetMax)}</span>}</div>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">{seg.map(x => <div key={x.k} className={x.c} style={{ width: `${(x.v / myTotal) * 100}%` }} />)}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
              {seg.map(x => <div key={x.k} className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-muted"><i className={cx('h-2 w-2 rounded-full', x.c)} />{x.k}</span><span className="num font-medium text-ink">{yuan(x.v)}</span></div>)}
            </div>
          </Card>

          <Card>
            <CardHead icon={<HandCoins size={18} />} title="账本" action={<Button variant="ghost" size="sm" onClick={() => go('ledger')}>打开<ChevronRight size={14} /></Button>} />
            <div className="grid grid-cols-2 gap-4">
              <Stat label="团队总支出" value={yuan(Math.round(total))} hint={`${s.expenses.filter(isSpend).length} 笔`} />
              <Stat label="我的待结" value={remain && Math.abs(remain.diff) >= 0.01 ? `${remain.diff > 0 ? '+' : '-'}${yuan(Math.abs(Math.round(remain.diff * 100) / 100))}` : '已结清'} tone={remain && remain.diff < -0.01 ? 'rose' : remain && remain.diff > 0.01 ? 'green' : undefined} hint={remain && remain.diff > 0.01 ? '别人要转给你' : remain && remain.diff < -0.01 ? '你需要转出' : `已摊 ${yuan(spend?.owed ?? 0)}`} />
            </div>
            {pendingTransfers > 0 && <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[12px] text-muted">全团还差 <b className="text-ink">{pendingTransfers}</b> 笔转账即可结清</div>}
          </Card>

          <button onClick={() => go('about')} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-4 text-left transition hover:border-brand-300 hover:bg-white lg:hidden">
            <Info size={18} className="text-brand-600" /><div className="flex-1"><div className="text-sm font-medium text-ink">关于这个产品</div><div className="text-[12px] text-muted">用户研究、指标体系与商业模式</div></div><ChevronRight size={16} className="text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  )
}
