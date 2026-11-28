import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Home as HomeIcon, Compass, CalendarRange, Wallet, Users, Info, RotateCcw, ChevronsUpDown, Plane, BarChart3 } from 'lucide-react'
import { AppCtx, useAppState } from './store'
import { NavCtx, type Route } from './nav'
import type { Page } from './utils/progress'
import type { State } from './types'
import { Avatar, Badge, ToastProvider, cx } from './components/ui'
import IdentitySheet from './components/IdentitySheet'
import JoinSheet from './components/JoinSheet'
import { readSharedFromHash, clearHash } from './utils/share'
import { track } from './utils/track'
import { dest } from './data/destinations'
import { addDays, mmdd } from './utils/date'
import Home from './pages/Home'
import Destinations from './pages/Destinations'
import DestDetail from './pages/DestDetail'
import Trip from './pages/Trip'
import Ledger from './pages/Ledger'
import Team from './pages/Team'
import About from './pages/About'
import Assistant from './components/Assistant'
const Dashboard = lazy(() => import('./pages/Dashboard'))

const NAV: { id: Page; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: '首页', icon: HomeIcon },
  { id: 'dest', label: '目的地', icon: Compass },
  { id: 'trip', label: '行程', icon: CalendarRange },
  { id: 'ledger', label: '账本', icon: Wallet },
  { id: 'board', label: '看板', icon: BarChart3 },
  { id: 'team', label: '成员', icon: Users },
]

export default function App() {
  const app = useAppState()
  const { s, reset, replace } = app
  const [route, setRoute] = useState<Route>({ page: 'home' })
  const [idOpen, setIdOpen] = useState(false)
  const [shared, setShared] = useState<State | null>(() => readSharedFromHash())
  const go = useCallback((page: Page, destId?: string) => { setRoute({ page, destId }); window.scrollTo({ top: 0 }) }, [])
  useEffect(() => { if (shared) track('share_link_open', { members: shared.members.length }) }, [shared])

  const me = s.members.find(m => m.id === s.currentId) ?? s.members[0]
  const d = dest(s.locked?.destId ?? s.destId)
  const active = route.page === 'about' ? 'about' : route.page

  const page = {
    home: <Home />, dest: route.destId ? <DestDetail id={route.destId} /> : <Destinations />,
    trip: <Trip />, ledger: <Ledger />, board: <Dashboard />, team: <Team />, about: <About />,
  }[route.page]

  return (
    <AppCtx.Provider value={app}>
      <NavCtx.Provider value={{ route, go }}>
        <ToastProvider>
          <div className="min-h-dvh lg:pl-64">
            {/* 桌面侧边栏 */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white lg:flex">
              <div className="flex h-16 items-center gap-2.5 px-5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white"><Plane size={17} /></div>
                <div><div className="text-[15px] font-semibold leading-tight text-ink">毕业旅行拼团</div><div className="text-[11px] text-muted">组队 · 决策 · 行程 · AA</div></div>
              </div>
              <button onClick={() => go('home')} className="mx-3 mb-3 overflow-hidden rounded-2xl border border-line text-left transition hover:shadow-card">
                <div className="relative h-20 bg-slate-200">
                  {d.photo ? <img src={d.photo} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-gradient-to-br from-brand-700 to-brand-400" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-2 left-3 text-[13px] font-semibold text-white">{s.locked ? `${d.name} · ${mmdd(s.locked.startDate)}–${mmdd(addDays(s.locked.startDate, d.days - 1))}` : '目的地投票中'}</div>
                </div>
                <div className="px-3 py-2.5"><div className="truncate text-[13px] font-medium text-ink">{s.trip.name}</div><div className="text-[12px] text-muted">{s.members.length} 人 · {s.members.filter(m => m.confirmed).length} 人已确认</div></div>
              </button>
              <nav className="flex-1 space-y-0.5 px-3">
                {NAV.map(n => (
                  <button key={n.id} onClick={() => go(n.id)} className={cx('flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition', active === n.id ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink')}>
                    <n.icon size={18} />{n.label}
                  </button>
                ))}
                <div className="my-3 border-t border-line" />
                <button onClick={() => go('about')} className={cx('flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition', active === 'about' ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink')}><Info size={18} />关于产品</button>
              </nav>
              <div className="border-t border-line p-3">
                <button onClick={() => setIdOpen(true)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-50">
                  {me && <Avatar m={me} size={34} />}
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 truncate text-sm font-medium text-ink">{me?.name}{me?.role === 'leader' && <Badge tone="amber">团长</Badge>}</div><div className="text-[11px] text-muted">切换身份（演示）</div></div>
                  <ChevronsUpDown size={16} className="text-slate-400" />
                </button>
                <button onClick={() => confirm('恢复为演示数据？当前修改将丢失') && reset()} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-muted hover:text-ink"><RotateCcw size={13} />重置演示数据</button>
              </div>
            </aside>

            {/* 移动端顶栏 */}
            <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white"><Plane size={16} /></div>
              <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-semibold text-ink">{s.trip.name}</div><div className="truncate text-[11px] text-muted">{s.locked ? `${d.name} · ${mmdd(s.locked.startDate)} 出发` : '目的地投票中'} · {s.members.length} 人</div></div>
              <button onClick={() => setIdOpen(true)} className="flex items-center gap-1.5 rounded-full border border-line py-1 pl-1 pr-2.5 text-[12px] font-medium text-slate-700" aria-label="切换身份">
                {me && <Avatar m={me} size={24} />}{me?.name}<ChevronsUpDown size={13} className="text-slate-400" />
              </button>
            </header>

            <main key={route.page + (route.destId ?? '')} className="anim-rise mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8"><Suspense fallback={<div className="py-20 text-center text-sm text-muted">加载中…</div>}>{page}</Suspense></main>

            {/* 移动端底部导航 */}
            <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
              {NAV.map(n => (
                <button key={n.id} onClick={() => go(n.id)} className={cx('flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', active === n.id ? 'text-brand-700' : 'text-slate-500')}>
                  <n.icon size={21} strokeWidth={active === n.id ? 2.3 : 1.8} />{n.label}
                </button>
              ))}
            </nav>
          </div>
          <Assistant />
          <IdentitySheet open={idOpen} onClose={() => setIdOpen(false)} />
          {shared && <JoinSheet shared={shared} onCancel={() => { clearHash(); setShared(null) }} onDone={(n, source) => {
            replace(n); clearHash(); setShared(null)
            if (source === 'new') { track('member_join', { source: 'link' }); go('dest') } else go('home')
          }} />}
        </ToastProvider>
      </NavCtx.Provider>
    </AppCtx.Provider>
  )
}
