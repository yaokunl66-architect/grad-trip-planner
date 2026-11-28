import type { Item } from '../types'
import { haversine } from '../utils/pricing'

/**
 * 当日路线示意图：把行程点的经纬度投影到画布，按时间顺序连线。
 * 不依赖地图瓦片（国内外网络都能显示），精确导航通过「高德地图」深链完成。
 */
export default function RouteMap({ items, height = 260 }: { items: Item[]; height?: number }) {
  const pts = items.filter(i => i.lat != null && i.lng != null)
  if (!pts.length) return <div className="flex items-center justify-center rounded-2xl bg-slate-50 text-[13px] text-muted" style={{ height }}>这一天还没有带位置的行程点</div>
  const W = 480, H = 340, P = 60
  const lats = pts.map(p => p.lat!), lngs = pts.map(p => p.lng!)
  const midLat = (Math.max(...lats) + Math.min(...lats)) / 2
  const kx = Math.cos(midLat * Math.PI / 180)
  const spanX = Math.max((Math.max(...lngs) - Math.min(...lngs)) * kx, 0.01), spanY = Math.max(Math.max(...lats) - Math.min(...lats), 0.01)
  const scale = Math.min((W - 2 * P) / spanX, (H - 2 * P) / spanY)
  const cx0 = (Math.max(...lngs) + Math.min(...lngs)) / 2, cy0 = midLat
  const xy = (p: Item) => [W / 2 + (p.lng! - cx0) * kx * scale, H / 2 - (p.lat! - cy0) * scale] as const
  const total = pts.slice(1).reduce((a, p, i) => a + haversine({ lat: pts[i].lat!, lng: pts[i].lng! }, { lat: p.lat!, lng: p.lng! }), 0)
  const kmPerPx = 1 / (scale / 111)
  const barKm = [0.5, 1, 2, 5, 10, 20, 50].find(k => k / kmPerPx > 60) ?? 50

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-[#f3f6f4]" style={{ height }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img" aria-label="当日路线示意图">
        <defs>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="#e3e9e6" strokeWidth="1" /></pattern>
        </defs>
        <rect width={W} height={H} fill="url(#grid)" />
        {pts.length > 1 && <polyline points={pts.map(p => xy(p).join(',')).join(' ')} fill="none" stroke="#137e6f" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" strokeLinejoin="round" />}
        {pts.map((p, i) => {
          const [x, y] = xy(p)
          const lw = Math.min(170, p.place.length * 16.5 + 20)
          const left = x > W - lw - 30
          return (
            <g key={p.id}>
              <circle cx={x} cy={y} r="16" fill="#137e6f" stroke="white" strokeWidth="3" />
              <text x={x} y={y + 4.5} textAnchor="middle" fontSize="15" fontWeight="700" fill="white">{i + 1}</text>
              <g transform={`translate(${left ? x - 22 : x + 22}, ${y - 13})`}>
                <rect x={left ? -lw : 0} y="-1" width={lw} height="30" rx="9" fill="white" stroke="#eaecf0" />
                <text x={left ? -9 : 9} y="19.5" textAnchor={left ? 'end' : 'start'} fontSize="16" fontWeight="500" fill="#101828">{p.place.length > 10 ? p.place.slice(0, 10) + '…' : p.place}</text>
              </g>
            </g>
          )
        })}
        <g transform={`translate(${W - 24 - barKm / kmPerPx}, ${H - 24})`}>
          <line x1="0" y1="0" x2={barKm / kmPerPx} y2="0" stroke="#667085" strokeWidth="2" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="#667085" strokeWidth="2" /><line x1={barKm / kmPerPx} y1="-4" x2={barKm / kmPerPx} y2="4" stroke="#667085" strokeWidth="2" />
          <text x={barKm / kmPerPx / 2} y="-8" textAnchor="middle" fontSize="13" fill="#667085">{barKm} km</text>
        </g>
        <g transform="translate(30, 34)"><text textAnchor="middle" fontSize="12" fontWeight="700" fill="#667085">N</text><path d="M0 4 L5 16 L0 13 L-5 16 Z" fill="#667085" /></g>
      </svg>
      <div className="absolute left-3 top-3 rounded-lg bg-white/90 px-2.5 py-1 text-[12px] font-medium text-slate-700 shadow-sm backdrop-blur">{pts.length} 站 · 直线约 {total.toFixed(1)} km</div>
    </div>
  )
}

export const amapMarker = (i: Item) => `https://uri.amap.com/marker?position=${i.lng},${i.lat}&name=${encodeURIComponent(i.place)}&src=grad-trip&coordinate=wgs84&callnative=1`
export const amapRoute = (a: Item, b: Item) => `https://uri.amap.com/navigation?from=${a.lng},${a.lat},${encodeURIComponent(a.place)}&to=${b.lng},${b.lat},${encodeURIComponent(b.place)}&mode=car&src=grad-trip&coordinate=wgs84&callnative=1`
