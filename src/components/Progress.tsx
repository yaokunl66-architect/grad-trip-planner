import { useState } from 'react'
import { CheckCircle2, Circle, ArrowRight, BellRing, Check } from 'lucide-react'
import type { State } from '../types'
import { steps, type TabId } from '../utils/progress'
import { Btn, Card } from './ui'
import { copyText } from '../store'
import { shareLink } from '../utils/share'
import { track } from '../utils/track'
import { DESTS } from '../data/mock'
import { addDays, mmdd } from '../utils/date'

/** 团长视角的进度条 + 下一步待办：把「组织者脑子里的清单」显性化 */
export default function Progress({ s, goto }: { s: State; goto: (t: TabId) => void }) {
  const list = steps(s)
  const doneN = list.filter(x => x.done).length
  const next = list.find(x => !x.done)
  const me = s.members.find(m => m.id === s.currentId)
  const isLeader = me?.role === 'leader'
  const [copied, setCopied] = useState(false)

  const pendingNames = next?.key === 'vote'
    ? s.members.filter(m => !(s.votes[m.id] ?? []).length).map(m => m.name)
    : next?.key === 'rsvp' ? s.members.filter(m => !m.confirmed).map(m => m.name) : []
  const dest = DESTS.find(d => d.id === s.locked?.destId)
  const reminder = next?.key === 'rsvp' && s.locked && dest
    ? `${pendingNames.map(n => '@' + n).join(' ')} 毕业旅行已定：${dest.name} ${mmdd(s.locked.startDate)}–${mmdd(addDays(s.locked.startDate, dest.days - 1))}，人均约 ¥${dest.costPerPerson}。麻烦今天内点链接确认是否参加，方便订房🙏\n${shareLink(s)}`
    : `${pendingNames.map(n => '@' + n).join(' ')} 毕业旅行目的地投票还差你们～点链接选出你最想去的地方（每人 2 票）：\n${shareLink(s)}`

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-slate-800">成团进度</div>
        <div className="text-sm text-slate-500"><b className="text-cyan-600">{doneN}</b>/{list.length} 步</div>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style={{ width: `${(doneN / list.length) * 100}%` }} /></div>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {list.map(x => (
          <li key={x.key}>
            <button onClick={() => goto(x.tab)} className={`w-full rounded-xl p-2 text-left transition hover:bg-slate-50 ${x === next ? 'bg-amber-50 ring-1 ring-amber-300' : ''}`}>
              <div className="flex items-center gap-1 text-sm font-medium text-slate-700">
                {x.done ? <CheckCircle2 size={15} className="shrink-0 text-emerald-500" /> : <Circle size={15} className={`shrink-0 ${x === next ? 'text-amber-500' : 'text-slate-300'}`} />}{x.title}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500">{x.detail}</div>
            </button>
          </li>
        ))}
      </ol>
      {next ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm">
          <span className="min-w-0 flex-1 text-amber-800">
            <b>下一步：</b>{next.action}
            {pendingNames.length > 0 && <span className="text-amber-700/80">（{pendingNames.join('、')}）</span>}
            {next.key === 'lock' && !isLeader && <span className="text-amber-700/80">，需切换到团长身份</span>}
          </span>
          {pendingNames.length > 0 && (
            <Btn onClick={async () => { if (await copyText(reminder)) { track('reminder_copy', { step: next.key, count: pendingNames.length }); setCopied(true); setTimeout(() => setCopied(false), 1800) } }}>
              {copied ? <Check size={14} /> : <BellRing size={14} />}{copied ? '已复制' : '复制提醒文案'}
            </Btn>
          )}
          <Btn kind="ghost" onClick={() => goto(next.tab)}>去处理<ArrowRight size={14} /></Btn>
        </div>
      ) : <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">🎉 全部完成，旅途愉快！账已结清。</div>}
    </Card>
  )
}
