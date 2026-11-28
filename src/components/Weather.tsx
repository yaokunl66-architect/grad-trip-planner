import { Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudLightning, Snowflake, Loader2 } from 'lucide-react'
import { tripWeather, nowForecast, useAsync, wmo, type DayWeather } from '../utils/weather'
import { addDays, mmdd, weekday } from '../utils/date'
import { cx } from './ui'

const ICONS = { sun: Sun, 'cloud-sun': CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, storm: CloudLightning, snow: Snowflake }
const ICON_COLOR = { sun: 'text-amber-500', 'cloud-sun': 'text-amber-500', cloud: 'text-slate-400', fog: 'text-slate-400', drizzle: 'text-sky-500', rain: 'text-sky-500', storm: 'text-violet-500', snow: 'text-sky-300' }
const WD = ['日', '一', '二', '三', '四', '五', '六']

export function WeatherIcon({ code, size = 20 }: { code: number; size?: number }) {
  const w = wmo(code); const I = ICONS[w.icon]
  return <I size={size} className={ICON_COLOR[w.icon]} aria-label={w.label} />
}

function DayCell({ d, rainLabel }: { d: DayWeather; rainLabel: (v: number) => string }) {
  return (
    <div className="flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-xl bg-slate-50 px-2 py-2.5 text-center">
      <div className="text-[11px] text-muted">{mmdd(d.date)} 周{WD[weekday(d.date)]}</div>
      <WeatherIcon code={d.code} size={22} />
      <div className="text-[12px] font-medium text-ink">{wmo(d.code).label}</div>
      <div className="num text-[12px] text-slate-600">{d.tMin}° / <b className="text-ink">{d.tMax}°</b></div>
      <div className="num text-[11px] text-sky-600">{rainLabel(d.rain)}</div>
    </div>
  )
}

/** 行程日期天气：16 天内为预报，否则为去年同期实测（Open-Meteo） */
export function TripWeather({ lat, lng, start, days, compact }: { lat: number; lng: number; start: string; days: number; compact?: boolean }) {
  const w = useAsync(() => tripWeather(lat, lng, start, days), [lat, lng, start, days])
  if (w.loading) return <div className="flex h-24 items-center justify-center text-sm text-muted"><Loader2 size={16} className="mr-2 animate-spin" />正在获取天气…</div>
  if (w.error || !w.data) return <div className="rounded-xl bg-slate-50 p-3 text-[13px] text-muted">天气服务暂时不可用，稍后再试</div>
  const hist = w.data.kind === 'history'
  const rainy = w.data.days.filter(d => (hist ? d.rain >= 1 : d.rain >= 50)).length
  const hot = Math.max(...w.data.days.map(d => d.tMax))
  return (
    <div>
      <div className={cx('no-scrollbar flex gap-2 overflow-x-auto', compact && 'pb-0.5')}>
        {w.data.days.map((d, i) => <DayCell key={d.date} d={hist ? { ...d, date: addDays(start, i) } : d} rainLabel={v => hist ? (v >= 0.1 ? `${v.toFixed(1)} mm` : '无雨') : `降水 ${v}%`} />)}
      </div>
      <p className="mt-2 text-[12px] text-muted">
        {hist ? `参考去年同期实测：${rainy} 天有雨，最高 ${hot}°C。` : `未来预报：${rainy} 天降水概率较高，最高 ${hot}°C。`}
        {rainy >= 2 ? ' 建议带伞，户外放上午。' : hot >= 33 ? ' 注意防暑。' : ' 适合出行。'}
        <span className="text-slate-400"> · 数据：Open-Meteo</span>
      </p>
    </div>
  )
}

/** 目的地当下 7 天天气（"最近那边怎么样"） */
export function NowWeather({ lat, lng }: { lat: number; lng: number }) {
  const w = useAsync(() => nowForecast(lat, lng), [lat, lng])
  if (w.loading) return <div className="flex h-24 items-center justify-center text-sm text-muted"><Loader2 size={16} className="mr-2 animate-spin" />正在获取实时天气…</div>
  if (w.error || !w.data) return <div className="rounded-xl bg-slate-50 p-3 text-[13px] text-muted">天气服务暂时不可用</div>
  return <div className="no-scrollbar flex gap-2 overflow-x-auto">{w.data.map(d => <DayCell key={d.date} d={d} rainLabel={v => `降水 ${v}%`} />)}</div>
}
