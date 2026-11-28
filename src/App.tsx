import { useEffect, useState } from 'react'
import { Users, Target, Map, Wallet, Lightbulb, RotateCcw, GraduationCap } from 'lucide-react'
import { useApp } from './store'
import Team from './components/Team'
import Align from './components/Align'
import Itinerary from './components/Itinerary'
import Expenses from './components/Expenses'
import About from './components/About'
import { Avatar } from './components/ui'
import JoinModal from './components/JoinModal'
import { readSharedFromHash, clearHash } from './utils/share'
import { track } from './utils/track'
import type { TabId } from './utils/progress'
import type { State } from './types'

const TABS: { id: TabId; label: string; icon: typeof Users }[] = [
  { id: 'team', label: '总览', icon: Users },
  { id: 'align', label: '意向对齐', icon: Target },
  { id: 'trip', label: '行程', icon: Map },
  { id: 'money', label: '费用', icon: Wallet },
  { id: 'about', label: '产品说明', icon: Lightbulb },
]

export default function App() {
  const { s, up, reset, replace } = useApp()
  const [tab, setTab] = useState<TabId>('team')
  const [shared, setShared] = useState<State | null>(() => readSharedFromHash())
  useEffect(() => { if (shared) track('share_link_open', { members: shared.members.length }) }, [shared])
  const me = s.members.find(m => m.id === s.currentId) ?? s.members[0]
  const goto = (t: TabId) => { setTab(t); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-50 via-white to-amber-50/60 text-slate-800">
      <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 pt-3">
          <GraduationCap className="shrink-0 text-cyan-500" size={26} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold leading-tight sm:text-lg">毕业旅行拼团规划</h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">一键组队 · 统一行程 · 分摊费用</p>
          </div>
          <label className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-1 pr-2 text-xs">
            {me && <Avatar m={me} size={22} />}
            <span className="hidden text-slate-500 sm:inline">当前身份</span>
            <select aria-label="当前身份" className="max-w-[5.5rem] bg-transparent font-medium outline-none" value={s.currentId} onChange={e => up(d => { d.currentId = e.target.value })}>
              {s.members.map(m => <option key={m.id} value={m.id}>{m.name}{m.role === 'leader' ? '(团长)' : ''}</option>)}
            </select>
          </label>
          <button title="重置演示数据" aria-label="重置演示数据" onClick={() => confirm('重置为演示数据？当前修改将丢失') && reset()} className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><RotateCcw size={16} /></button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          {TABS.map(t => (
            <button key={t.id} onClick={() => goto(t.id)} className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition ${tab === t.id ? 'bg-cyan-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
              <t.icon size={15} />{t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-4">
        {tab === 'team' && <Team s={s} up={up} replace={replace} goto={goto} />}
        {tab === 'align' && <Align s={s} up={up} goto={goto} />}
        {tab === 'trip' && <Itinerary s={s} up={up} />}
        {tab === 'money' && <Expenses s={s} up={up} />}
        {tab === 'about' && <About s={s} />}
      </main>
      {shared && <JoinModal shared={shared} onCancel={() => { clearHash(); setShared(null) }} onDone={(n, source) => {
        replace(n); clearHash(); setShared(null)
        if (source === 'new') { track('member_join', { source: 'link' }); goto('align') } else goto('team')
      }} />}
      <footer className="mx-auto max-w-5xl px-4 pb-8 pt-2 text-center text-xs text-slate-400">
        数据仅保存在本机浏览器 · <button className="text-cyan-600 underline" onClick={() => confirm('重置为演示数据？') && reset()}>重置演示数据</button>
      </footer>
    </div>
  )
}
