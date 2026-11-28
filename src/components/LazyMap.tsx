import { lazy, Suspense } from 'react'
import type { MapLine, MapPoint } from './MapView'
const MapView = lazy(() => import('./MapView'))
/** 地图按需加载（Leaflet 体积较大，不进首屏包） */
export default function LazyMap(p: { points: MapPoint[]; lines?: MapLine[]; height?: number; className?: string }) {
  return <Suspense fallback={<div className={'flex items-center justify-center rounded-2xl border border-line bg-slate-50 text-[13px] text-muted ' + (p.className ?? '')} style={{ height: p.height ?? 320 }}>地图加载中…</div>}><MapView {...p} /></Suspense>
}
