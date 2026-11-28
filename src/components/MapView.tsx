import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { cx } from './ui'

export interface MapPoint { id: string; lat: number; lng: number; label: string; sub?: string; color: string; n?: number | string; href?: string }
export interface MapLine { points: [number, number][]; color: string }

/**
 * 真实地图：Leaflet + 高德街道瓦片（国内访问快、中文标注）。
 * 高德瓦片加载失败会自动切换到 Carto 开放底图。点位坐标为参考坐标，误差约数百米，精确导航走高德 App。
 */
const AMAP = 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}'
const CARTO = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'

export default function MapView({ points, lines = [], height = 320, className }: { points: MapPoint[]; lines?: MapLine[]; height?: number; className?: string }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false })
    let errors = 0
    const amap = L.tileLayer(AMAP, { subdomains: ['1', '2', '3', '4'], maxZoom: 18, attribution: '© 高德地图' })
    amap.on('tileerror', () => {
      if (++errors === 4) { m.removeLayer(amap); L.tileLayer(CARTO, { subdomains: 'abcd', maxZoom: 19, attribution: '© OpenStreetMap © CARTO' }).addTo(m); setFallback(true) }
    })
    amap.addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [])

  const key = JSON.stringify([points, lines])
  useEffect(() => {
    const m = map.current, g = layer.current
    if (!m || !g) return
    g.clearLayers()
    lines.forEach(l => { if (l.points.length > 1) L.polyline(l.points, { color: l.color, weight: 4, opacity: 0.85, dashArray: '1 8', lineCap: 'round' }).addTo(g) })
    points.forEach(p => {
      const icon = L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 14], html: `<div style="width:28px;height:28px;border-radius:50%;background:${p.color};color:#fff;font:700 12px/28px -apple-system,PingFang SC,sans-serif;text-align:center;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(16,24,40,.3)">${p.n ?? ''}</div>` })
      const html = `<div style="font:13px/1.45 -apple-system,PingFang SC,sans-serif;min-width:140px"><b style="color:#101828">${p.label}</b>${p.sub ? `<div style="color:#667085;font-size:12px">${p.sub}</div>` : ''}${p.href ? `<a href="${p.href}" target="_blank" rel="noreferrer" style="color:#137e6f;font-size:12px">在高德地图打开 ↗</a>` : ''}</div>`
      L.marker([p.lat, p.lng], { icon, title: p.label }).bindPopup(html).addTo(g)
    })
    const all = [...points.map(p => [p.lat, p.lng] as [number, number]), ...lines.flatMap(l => l.points)]
    if (all.length === 1) m.setView(all[0], 14)
    else if (all.length) m.fitBounds(L.latLngBounds(all), { padding: [36, 36], maxZoom: 15 })
    setTimeout(() => m.invalidateSize(), 50)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={cx('relative overflow-hidden rounded-2xl border border-line', className)} style={{ height }}>
      <div ref={el} className="h-full w-full" />
      {fallback && <div className="absolute bottom-1 left-1 z-[400] rounded bg-white/90 px-1.5 text-[10px] text-muted">已切换备用底图</div>}
    </div>
  )
}
