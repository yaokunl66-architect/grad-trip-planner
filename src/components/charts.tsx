import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from './ui'

/**
 * 轻量图表库（纯 SVG/HTML，无第三方依赖）。
 * 配色：经校验的分类色板（固定顺序，色盲安全），见 dataviz 规范；对比度不足的色块一律配可见数值或图例数值。
 */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17']
/** 类别 → 颜色：随实体固定，不随排名变化 */
export const CAT_COLORS: Record<string, string> = { 住宿: SERIES[0], 餐饮: SERIES[1], 门票: SERIES[2], 景点门票: SERIES[2], 娱乐: SERIES[3], 夜生活: SERIES[3], 交通: SERIES[4], 市内交通: SERIES[4], 其他: SERIES[5] }
const GRID = '#eaecf0', AXIS = '#98a2b3', MUTED = '#667085'
/** 色块上的文字：深浅自适应（浅色块用近黑字） */
export const inkOn = (c: string) => ['#00b894', '#f2a600', '#ee7fac', '#f47230'].includes(c) ? '#101828' : '#ffffff'
const money = (n: number) => n >= 10000 ? `${(n / 10000).toFixed(1)}万` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n))

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** 悬停提示：跟随指针，限制在容器内 */
function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const left = Math.min(Math.max(8, x + 12), Math.max(8, w - 190))
  return <div className="pointer-events-none absolute z-10 min-w-[140px] max-w-[200px] rounded-xl border border-line bg-white px-3 py-2 text-[12px] shadow-pop" style={{ left, top: Math.max(0, y - 10) }}>{children}</div>
}
const TipRow = ({ color, label, value }: { color?: string; label: ReactNode; value: ReactNode }) => (
  <div className="flex items-center justify-between gap-3 py-0.5"><span className="flex items-center gap-1.5 text-muted">{color && <i className="h-2 w-2 rounded-sm" style={{ background: color }} />}{label}</span><b className="num text-ink">{value}</b></div>
)

export function Legend({ items, className }: { items: { label: string; color: string; value?: string }[]; className?: string }) {
  return <div className={cx('flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-600', className)}>{items.map(i => <span key={i.label} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />{i.label}{i.value && <b className="num font-medium text-ink">{i.value}</b>}</span>)}</div>
}

const niceMax = (v: number) => { if (v <= 0) return 100; const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p }

/* ---------- 分组柱状图：如「预算 vs 实际」 ---------- */
export function GroupedBars({ groups, series, height = 220, unit = '¥' }: { groups: { label: string; values: number[] }[]; series: { name: string; color: string }[]; height?: number; unit?: string }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null)
  const padL = 40, padB = 26, padT = 18, H = height
  const max = niceMax(Math.max(...groups.flatMap(g => g.values), 1))
  const plotW = Math.max(0, w - padL - 4), band = plotW / Math.max(1, groups.length)
  const barW = Math.min(24, (band - 12) / series.length - 2)
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  const bar = (x: number, v: number) => { const top = y(v), base = y(0), h = Math.max(0, base - top), r = Math.min(4, h); return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${base} Z` }
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
      {w > 0 && <svg width={w} height={H} role="img" aria-label={`${series.map(s => s.name).join('与')}对比柱状图`}>
        {ticks.map(t => <g key={t}><line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS}>{money(t)}</text></g>)}
        {groups.map((g, i) => {
          const x0 = padL + band * i + (band - (barW + 2) * series.length) / 2
          return (
            <g key={g.label} onMouseMove={e => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top }) }}>
              <rect x={padL + band * i} y={padT} width={band} height={H - padT - padB} fill={hover?.i === i ? '#f2f4f7' : 'transparent'} />
              {g.values.map((v, j) => <path key={j} d={bar(x0 + j * (barW + 2), v)} fill={series[j].color} />)}
              <text x={padL + band * i + band / 2} y={H - 8} textAnchor="middle" fontSize="11.5" fill={MUTED}>{g.label}</text>
            </g>
          )
        })}
        <line x1={padL} x2={w} y1={y(0)} y2={y(0)} stroke={AXIS} />
      </svg>}
      {hover && <Tip x={hover.x} y={hover.y} w={w}><div className="mb-1 font-semibold text-ink">{groups[hover.i].label}</div>{series.map((s, j) => <TipRow key={s.name} color={s.color} label={s.name} value={`${unit}${Math.round(groups[hover.i].values[j]).toLocaleString()}`} />)}{series.length === 2 && <TipRow label="差额" value={`${groups[hover.i].values[1] - groups[hover.i].values[0] > 0 ? '+' : ''}${Math.round(groups[hover.i].values[1] - groups[hover.i].values[0]).toLocaleString()}`} />}</Tip>}
      <Legend className="mt-2" items={series.map(s => ({ label: s.name, color: s.color }))} />
    </div>
  )
}

/* ---------- 折线图：如「累计支出 vs 计划」 ---------- */
export function LineChart({ labels, series, height = 220, unit = '¥', refLine }: { labels: string[]; series: { name: string; color: string; values: (number | null)[]; area?: boolean }[]; height?: number; unit?: string; refLine?: { value: number; label: string } }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hi, setHi] = useState<number | null>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const padL = 44, padR = 12, padB = 26, padT = 16, H = height
  const all = series.flatMap(s => s.values.filter((v): v is number => v != null)).concat(refLine ? [refLine.value] : [])
  const max = niceMax(Math.max(...all, 1))
  const plotW = Math.max(1, w - padL - padR)
  const x = (i: number) => padL + (labels.length <= 1 ? plotW / 2 : (plotW * i) / (labels.length - 1))
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHi(null)}>
      {w > 0 && <svg width={w} height={H} role="img" aria-label="折线图"
        onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = e.clientX - r.left; const i = Math.round(((px - padL) / plotW) * (labels.length - 1)); setHi(Math.max(0, Math.min(labels.length - 1, i))); setPos({ x: px, y: e.clientY - r.top }) }}>
        {ticks.map(t => <g key={t}><line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={GRID} /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS}>{money(t)}</text></g>)}
        {labels.map((l, i) => <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11.5" fill={MUTED}>{l}</text>)}
        {refLine && <g><line x1={padL} x2={w - padR} y1={y(refLine.value)} y2={y(refLine.value)} stroke="#d92d20" strokeWidth="1.5" /><text x={w - padR} y={y(refLine.value) - 6} textAnchor="end" fontSize="11" fill="#b42318">{refLine.label} {unit}{money(refLine.value)}</text></g>}
        {series.map(s => {
          const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)] as const).filter((p): p is readonly [number, number] => !!p)
          if (!pts.length) return null
          const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
          return (
            <g key={s.name}>
              {s.area && <path d={`${d} L${pts[pts.length - 1][0]},${y(0)} L${pts[0][0]},${y(0)} Z`} fill={s.color} opacity="0.1" />}
              <path d={d} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4.5" fill={s.color} stroke="white" strokeWidth="2" />
            </g>
          )
        })}
        {hi != null && <line x1={x(hi)} x2={x(hi)} y1={padT} y2={H - padB} stroke={AXIS} strokeWidth="1" />}
        {hi != null && series.map(s => s.values[hi] != null && <circle key={s.name} cx={x(hi)} cy={y(s.values[hi]!)} r="4.5" fill={s.color} stroke="white" strokeWidth="2" />)}
      </svg>}
      {hi != null && <Tip x={pos.x} y={pos.y} w={w}><div className="mb-1 font-semibold text-ink">{labels[hi]}</div>{series.map(s => <TipRow key={s.name} color={s.color} label={s.name} value={s.values[hi] == null ? '—' : `${unit}${Math.round(s.values[hi]!).toLocaleString()}`} />)}</Tip>}
      <Legend className="mt-2" items={series.map(s => ({ label: s.name, color: s.color }))} />
    </div>
  )
}

/* ---------- 环形图：如「钱花在哪」 ---------- */
export function Donut({ items, size = 168, center, sub, stack }: { items: { label: string; value: number; color: string }[]; size?: number; center: ReactNode; sub?: ReactNode; stack?: boolean }) {
  const [hi, setHi] = useState<number | null>(null)
  const total = items.reduce((a, i) => a + i.value, 0) || 1
  const R = size / 2, r = R - 22, gap = 0.012
  let acc = 0
  const arcs = items.filter(i => i.value > 0).map(i => {
    const a0 = (acc / total) * Math.PI * 2 + gap, a1 = ((acc + i.value) / total) * Math.PI * 2 - gap
    acc += i.value
    const p = (a: number, rad: number) => [R + rad * Math.sin(a), R - rad * Math.cos(a)]
    const large = a1 - a0 > Math.PI ? 1 : 0
    const [x0, y0] = p(a0, R - 2), [x1, y1] = p(a1, R - 2), [x2, y2] = p(a1, r), [x3, y3] = p(a0, r)
    return { ...i, d: `M${x0},${y0} A${R - 2},${R - 2} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z` }
  })
  const h = hi != null ? arcs[hi] : null
  return (
    <div className={cx('flex flex-col items-center gap-4', !stack && 'sm:flex-row sm:items-center')}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} role="img" aria-label="占比环形图">
          {arcs.map((a, i) => <path key={a.label} d={a.d} fill={a.color} opacity={hi == null || hi === i ? 1 : 0.35} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className="transition-opacity" />)}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {h ? <><div className="text-[12px] text-muted">{h.label}</div><div className="num text-lg font-semibold text-ink">¥{Math.round(h.value).toLocaleString()}</div><div className="num text-[12px] text-muted">{Math.round((h.value / total) * 100)}%</div></>
            : <>{center}{sub && <div className="text-[11px] text-muted">{sub}</div>}</>}
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1.5 text-[13px]">
        {arcs.map((a, i) => (
          <li key={a.label} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={cx('flex items-center gap-2 rounded-lg px-1.5 py-0.5', hi === i && 'bg-slate-50')}>
            <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: a.color }} /><span className="flex-1 truncate text-slate-700">{a.label}</span>
            <span className="num text-muted">{Math.round((a.value / total) * 100)}%</span><span className="num w-16 text-right font-medium text-ink">¥{Math.round(a.value).toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- 横向条形：如「每人已付 / 应摊」 ---------- */
export function HBars({ rows, series, unit = '¥' }: { rows: { label: ReactNode; key: string; values: number[]; highlight?: boolean }[]; series: { name: string; color: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.flatMap(r => r.values))
  return (
    <div>
      <ul className="space-y-2.5">
        {rows.map(r => (
          <li key={r.key} className={cx('grid grid-cols-[72px_1fr] items-center gap-2 rounded-lg', r.highlight && 'bg-brand-50/50')}>
            <div className="truncate text-[12.5px] text-slate-700">{r.label}</div>
            <div className="space-y-1">
              {r.values.map((v, j) => (
                <div key={j} className="flex items-center gap-2" title={`${series[j].name} ${unit}${Math.round(v).toLocaleString()}`}>
                  <div className="h-2.5 rounded-r" style={{ width: `${(v / max) * 100}%`, minWidth: v > 0 ? 3 : 0, background: series[j].color }} />
                  <span className="num shrink-0 text-[11px] text-muted">{unit}{Math.round(v).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <Legend className="mt-3" items={series.map(s => ({ label: s.name, color: s.color }))} />
    </div>
  )
}

/* ---------- 甘特图：行程按天 × 时刻 ---------- */
export interface GanttBar { start: number; end: number; label: string; color: string; detail?: string }
export function Gantt({ rows, from = 7, to = 24 }: { rows: { label: string; sub?: string; bars: GanttBar[] }[]; from?: number; to?: number }) {
  const [tip, setTip] = useState<{ b: GanttBar; x: number; y: number } | null>(null)
  const [ref, w] = useWidth<HTMLDivElement>()
  const span = to - from
  const pct = (h: number) => `${((Math.min(to, Math.max(from, h)) - from) / span) * 100}%`
  const hours = Array.from({ length: Math.floor(span / 3) + 1 }, (_, i) => from + i * 3)
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setTip(null)}>
      <div className="grid grid-cols-[64px_1fr] gap-x-2">
        <div />
        <div className="relative mb-1 h-4 text-[11px] text-muted">{hours.map(h => <span key={h} className="num absolute -translate-x-1/2" style={{ left: pct(h) }}>{h}:00</span>)}</div>
        {rows.map(r => (
          <div key={r.label} className="contents">
            <div className="flex flex-col justify-center py-1.5"><div className="text-[12.5px] font-medium text-ink">{r.label}</div>{r.sub && <div className="num text-[11px] text-muted">{r.sub}</div>}</div>
            <div className="relative h-11 border-t border-line">
              {hours.map(h => <span key={h} className="absolute inset-y-0 w-px bg-line" style={{ left: pct(h) }} />)}
              {r.bars.map((b, i) => (
                <div key={i} onMouseMove={e => { const rr = ref.current!.getBoundingClientRect(); setTip({ b, x: e.clientX - rr.left, y: e.clientY - rr.top }) }}
                  className="absolute top-1.5 flex h-8 items-center overflow-hidden rounded-[4px] px-1.5 text-[11px] font-medium ring-2 ring-white"
                  style={{ left: pct(b.start), width: `calc(${pct(b.end)} - ${pct(b.start)})`, background: b.color, color: inkOn(b.color) }}>
                  <span className="truncate">{b.label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {tip && <Tip x={tip.x} y={tip.y} w={w}><div className="font-semibold text-ink">{tip.b.label}</div><div className="num text-muted">{fmtH(tip.b.start)}–{fmtH(tip.b.end)}</div>{tip.b.detail && <div className="mt-1 text-slate-600">{tip.b.detail}</div>}</Tip>}
    </div>
  )
}
export const fmtH = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

/* ---------- 堆叠柱状图：如「每天计划花费（按类别）」 ---------- */
export function StackedBars({ groups, keys, height = 220 }: { groups: { label: string; parts: number[] }[]; keys: { name: string; color: string }[]; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null)
  const padL = 40, padB = 26, padT = 18, H = height
  const max = niceMax(Math.max(...groups.map(g => g.parts.reduce((a, b) => a + b, 0)), 1))
  const plotW = Math.max(0, w - padL - 4), band = plotW / Math.max(1, groups.length), barW = Math.min(28, band * 0.5)
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
      {w > 0 && <svg width={w} height={H} role="img" aria-label="堆叠柱状图">
        {ticks.map(t => <g key={t}><line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS}>{money(t)}</text></g>)}
        {groups.map((g, i) => {
          const x = padL + band * i + (band - barW) / 2
          let acc = 0
          const total = g.parts.reduce((a, b) => a + b, 0)
          return (
            <g key={g.label} onMouseMove={e => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top }) }}>
              <rect x={padL + band * i} y={padT} width={band} height={H - padT - padB} fill={hover?.i === i ? '#f2f4f7' : 'transparent'} />
              {g.parts.map((v, j) => {
                if (v <= 0) return null
                const y0 = y(acc), y1 = y(acc + v); acc += v
                const h = Math.max(0, y0 - y1 - 2), topMost = acc >= total - 0.001
                return topMost
                  ? <path key={j} d={`M${x},${y0} V${y0 - h + Math.min(4, h)} Q${x},${y0 - h} ${x + Math.min(4, h)},${y0 - h} H${x + barW - Math.min(4, h)} Q${x + barW},${y0 - h} ${x + barW},${y0 - h + Math.min(4, h)} V${y0} Z`} fill={keys[j].color} />
                  : <rect key={j} x={x} y={y0 - h} width={barW} height={h} fill={keys[j].color} />
              })}
              <text x={x + barW / 2} y={y(total) - 6} textAnchor="middle" fontSize="11" fill={MUTED}>{money(total)}</text>
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="11.5" fill={MUTED}>{g.label}</text>
            </g>
          )
        })}
        <line x1={padL} x2={w} y1={y(0)} y2={y(0)} stroke={AXIS} />
      </svg>}
      {hover && <Tip x={hover.x} y={hover.y} w={w}><div className="mb-1 font-semibold text-ink">{groups[hover.i].label}</div>{keys.map((k, j) => groups[hover.i].parts[j] > 0 && <TipRow key={k.name} color={k.color} label={k.name} value={`¥${Math.round(groups[hover.i].parts[j]).toLocaleString()}`} />)}<TipRow label="合计" value={`¥${Math.round(groups[hover.i].parts.reduce((a, b) => a + b, 0)).toLocaleString()}`} /></Tip>}
      <Legend className="mt-2" items={keys.map(k => ({ label: k.name, color: k.color }))} />
    </div>
  )
}

/* ---------- 桑基图：资金流向（出资人 → 资金池 → 用途 / 结余） ---------- */
export interface SankeyNode { id: string; label: string; value: number; color: string; sub?: string }
export function Sankey({ left, center, right, height }: { left: SankeyNode[]; center: SankeyNode; right: SankeyNode[]; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hi, setHi] = useState<string | null>(null)
  const H = height ?? Math.max(240, Math.max(left.length, right.length) * 36 + 24)
  const total = Math.max(center.value, left.reduce((a, n) => a + n.value, 0), right.reduce((a, n) => a + n.value, 0), 1)
  const gap = 6, nodeW = 10, labelW = w < 520 ? 74 : 120
  // 统一比例：同一条流在两端粗细一致
  const k = (H - gap * Math.max(0, Math.max(left.length, right.length) - 1)) / total
  const col = (nodes: SankeyNode[]) => {
    const tot = nodes.reduce((a, n) => a + Math.max(2, n.value * k), 0) + gap * (nodes.length - 1)
    let y = (H - tot) / 2
    return nodes.map(n => { const h = Math.max(2, n.value * k); const r = { ...n, y, h }; y += h + gap; return r })
  }
  const L = col(left), R = col(right)
  const cx = w / 2 - nodeW / 2, lx = labelW, rx = w - labelW - nodeW
  const cH = center.value * k, cY = (H - cH) / 2
  let inY = cY, outY = cY
  const band = (x0: number, y0: number, h0: number, x1: number, y1: number, h1: number) => { const m = (x0 + x1) / 2; return `M${x0},${y0} C${m},${y0} ${m},${y1} ${x1},${y1} L${x1},${y1 + h1} C${m},${y1 + h1} ${m},${y0 + h0} ${x0},${y0 + h0} Z` }
  const scaleC = k
  return (
    <div ref={ref} className="relative">
      {w > 0 && <svg width={w} height={H} role="img" aria-label="资金流向图">
        {L.map(n => { const hIn = n.value * scaleC; const d = band(lx + nodeW, n.y, n.h, cx, inY, hIn); inY += hIn; return <path key={'l' + n.id} d={d} fill={n.color} opacity={hi && hi !== n.id ? 0.08 : 0.28} onMouseEnter={() => setHi(n.id)} onMouseLeave={() => setHi(null)} /> })}
        {R.map(n => { const hOut = n.value * scaleC; const d = band(cx + nodeW, outY, hOut, rx, n.y, n.h); outY += hOut; return <path key={'r' + n.id} d={d} fill={n.color} opacity={hi && hi !== n.id ? 0.08 : 0.32} onMouseEnter={() => setHi(n.id)} onMouseLeave={() => setHi(null)} /> })}
        {L.map(n => <g key={'ln' + n.id}><rect x={lx} y={n.y} width={nodeW} height={n.h} rx="2" fill={n.color} /><text x={lx - 8} y={n.y + n.h / 2 - 1} textAnchor="end" fontSize="12" fill="#344054">{n.label}</text><text x={lx - 8} y={n.y + n.h / 2 + 12} textAnchor="end" fontSize="11" fill={MUTED}>¥{Math.round(n.value).toLocaleString()}</text></g>)}
        <rect x={cx} y={cY} width={nodeW} height={cH} rx="2" fill={center.color} />
        <text x={cx + nodeW / 2} y={Math.max(12, cY - 8)} textAnchor="middle" fontSize="12" fontWeight="600" fill="#101828">{center.label} ¥{Math.round(center.value).toLocaleString()}</text>
        {R.map(n => <g key={'rn' + n.id}><rect x={rx} y={n.y} width={nodeW} height={n.h} rx="2" fill={n.color} /><text x={rx + nodeW + 8} y={n.y + n.h / 2 - 1} fontSize="12" fill="#344054">{n.label}</text><text x={rx + nodeW + 8} y={n.y + n.h / 2 + 12} fontSize="11" fill={MUTED}>¥{Math.round(n.value).toLocaleString()}{n.sub ? ` · ${n.sub}` : ''}</text></g>)}
      </svg>}
    </div>
  )
}
